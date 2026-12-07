using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Pare.Application.Subscriptions.DTOs;

namespace Pare.IntegrationTests;

[Collection("Api")]
public sealed class SubscriptionTest(ApiFactory factory)
{
    [Fact]
    public async Task Get_subscription_of_another_user_returns_404()
    {
        var clientA = await CreateSignedInClientAsync();
        var clientB = await CreateSignedInClientAsync();

        // A creates a subscription; the response says where it is, e.g. /api/subscriptions/1
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var created = await clientA.PostAsJsonAsync("/api/subscriptions", new SubscriptionWriteDto
        {
            Name = "Netflix",
            Price = 9.99m,
            Currency = "EUR",
            StartDate = today,
            NextBillingDate = today.AddMonths(1)
        });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var url = created.Headers.Location;

        var resA = await clientA.GetAsync(url);
        var resB = await clientB.GetAsync(url);

        // A sees it, so B gets 404 because it is not theirs, not because it does not exist
        Assert.Equal(HttpStatusCode.OK, resA.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, resB.StatusCode);
    }

    // A new client, already signed in to its own new account
    private async Task<HttpClient> CreateSignedInClientAsync()
    {
        var client = factory.CreateClient();
        var email = $"{Guid.NewGuid()}@test.com";

        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Test", email, password = "Password1" });
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>();

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.JwtToken);
        return client;
    }

    private sealed record AuthResponse(string JwtToken);
}
