using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Pare.Infrastructure.Data;

namespace Pare.IntegrationTests;

[Collection("Api")]
public sealed class AuthTests(ApiFactory factory)
{
    [Fact]
    public async Task Refresh_without_cookie_returns_401()
    {
        var client = factory.CreateClient();

        var res = await client.PostAsync("/api/auth/refresh", content: null);

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Register_saves_user_with_hashed_password()
    {
        var client = factory.CreateClient();
        // The database is shared by all tests, so every test uses its own email
        var email = $"{Guid.NewGuid()}@test.com";

        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Test", email, password = "Password1" });

        Assert.Equal(HttpStatusCode.Created, res.StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.Users.SingleAsync(u => u.Email == email);
        Assert.NotEqual("Password1", user.PasswordHash);
    }

    [Fact]
    public async Task Register_with_taken_email_returns_409()
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.com";

        var first = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "First", email, password = "Password1" });
        var second = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Second", email, password = "Password1" });

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);

        // SingleAsync throws if there are two users with this email
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.Users.SingleAsync(u => u.Email == email);
        Assert.Equal("First", user.Name);
    }

    [Fact]
    public async Task Register_with_weak_password_returns_400()
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.com";

        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Test", email, password = "123" });

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Login_with_incorrect_password_returns_401()
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.com";

        await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Test", email, password = "Password1" });

        var res = await client.PostAsJsonAsync("/api/auth/login",
            new { email, password = "Wrong123" });

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }
}
