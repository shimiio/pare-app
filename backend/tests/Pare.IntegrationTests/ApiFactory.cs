using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Pare.Infrastructure.Data;
using Testcontainers.PostgreSql;

namespace Pare.IntegrationTests;

// Runs the real app against a throwaway Postgres in Docker
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Same version as in docker-compose.yml
    private readonly PostgreSqlContainer _db = new PostgreSqlBuilder("postgres:18").Build();

    private int _clientCount;

    // Before the tests: start the database, then create the tables with the real migrations
    public async Task InitializeAsync()
    {
        await _db.StartAsync();

        using var scope = Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Not Development: user secrets and appsettings.Development.json are not loaded, so the
        // tests cannot reach the dev database and run the same on any machine
        builder.UseEnvironment("Testing");

        // UseSetting, not ConfigureAppConfiguration: Program.cs reads these values before
        // the app is built, and ConfigureAppConfiguration would be applied too late
        builder.UseSetting("ConnectionStrings:DefaultConnection", _db.GetConnectionString());
        builder.UseSetting("Jwt:SecretKey", "integration-tests-only-key-0123456789-0123456789");
        builder.UseSetting("MediatR:LicenseKey", "");
        builder.UseSetting("Hangfire:Login", "test");
        builder.UseSetting("Hangfire:Password", "test");

        // No background jobs: they would change data in the middle of a test
        builder.ConfigureTestServices(services =>
        {
            var hangfireServer = services.Single(s =>
                s.ServiceType == typeof(IHostedService) &&
                s.ImplementationFactory?.Method.ReturnType == typeof(Hangfire.BackgroundJobServerHostedService));

            services.Remove(hangfireServer);
        });
    }

    // Every CreateClient() gets its own IP, sent the way Caddy sends it. Login and register are
    // limited per IP, so without this all tests would share one budget and start getting 429
    protected override void ConfigureClient(HttpClient client)
    {
        base.ConfigureClient(client);

        var n = Interlocked.Increment(ref _clientCount);
        client.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.0.{n / 256}.{n % 256}");
    }

    // After the tests: stop the app, then delete the container
    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        await _db.DisposeAsync();
    }
}

// One app and one database for all test classes marked [Collection("Api")]
[CollectionDefinition("Api")]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>;
