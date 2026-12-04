using System.Net;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Serilog;
using Hangfire;
using HangfireBasicAuthenticationFilter;
using Pare.API.Middleware;
using Pare.Infrastructure.Jobs;
using Pare.Application;
using Pare.Infrastructure;
using Pare.API.Extensions;
using Pare.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((ctx, config) =>
{
    config
        .ReadFrom.Configuration(ctx.Configuration)
        .WriteTo.Console()
        // Two weeks of files, then the oldest goes: the logs hold IP addresses of failed
        // sign-ins and rate-limited requests, which should not be kept longer than useful
        .WriteTo.File("logs/app.log", rollingInterval: RollingInterval.Day, retainedFileCountLimit: 14)
        .WriteTo.Seq(ctx.Configuration["Seq:ServerUrl"]!);
});

// Dependency Injections
builder.Services.AddApplication(builder.Configuration);
builder.Services.AddHttpContextAccessor();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddWebComponents(builder.Configuration);

var app = builder.Build();

// Migrate-only mode for Docker migrator service
if (args.Contains("--migrate-only"))
{
    Log.Information("Running in migrate-only mode...");
    using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    Log.Information("Migrations applied successfully.");
    return;
}

// Swagger
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Get Header from Caddy 
var forwardedOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor
};

forwardedOptions.KnownIPNetworks.Clear();
forwardedOptions.KnownProxies.Clear();
forwardedOptions.KnownIPNetworks.Add(new System.Net.IPNetwork(IPAddress.Parse("172.16.0.0"), 12));

app.UseForwardedHeaders(forwardedOptions);

// Middleware
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseRouting();
app.UseAuthentication();
// After authentication: the "global" policy counts requests per signed-in user
app.UseRateLimiter();
app.UseAuthorization();

// Hangfire dashboard
var dashboardOptions = new DashboardOptions
{
    StatsPollingInterval = 60000
};

if (app.Environment.IsDevelopment())
{
    dashboardOptions.Authorization = [];
}
else
{
    dashboardOptions.Authorization = [
        new HangfireCustomBasicAuthenticationFilter
        {
            User = builder.Configuration["Hangfire:Login"]
                ?? throw new InvalidOperationException("Hangfire:Login not configured"),
            Pass = builder.Configuration["Hangfire:Password"]
                ?? throw new InvalidOperationException("Hangfire:Password not configured")
        }
    ];
}

app.MapHangfireDashboard("/hangfire", dashboardOptions);

// Recurring jobs
using (var scope = app.Services.CreateScope())
{
    // CancellationToken.None is a placeholder: Hangfire substitutes a token that is cancelled on shutdown
    // Hourly: each user's day starts and their reminder hour comes at a different UTC hour, so
    // these run every hour and act on the users for whom it is time (see the jobs themselves).
    // Renewal at :05, so a payment day that ended at midnight is moved on in that first hour.
    RecurringJob.AddOrUpdate<RenewalJob>("renewal-job", job => job.ExecuteAsync(CancellationToken.None), "5 * * * *");
    RecurringJob.AddOrUpdate<ReminderJob>("reminder-job", job => job.ExecuteAsync(CancellationToken.None), "0 * * * *");
    RecurringJob.AddOrUpdate<TokenCleanupJob>("token-cleanup-job", job => job.ExecuteAsync(CancellationToken.None), "5 22 * * *");
    RecurringJob.AddOrUpdate<DemoCleanupJob>("demo-cleanup-job", job => job.ExecuteAsync(CancellationToken.None), "15 * * * *"); // hourly: a demo lives at most an hour past its 24
}

app.MapControllers();
app.Run();
