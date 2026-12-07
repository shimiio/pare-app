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
        var url = await CreateSubscriptionAsync(clientA);

        var resA = await clientA.GetAsync(url);
        var resB = await clientB.GetAsync(url);

        // A sees it, so B gets 404 because it is not theirs, not because it does not exist
        Assert.Equal(HttpStatusCode.OK, resA.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, resB.StatusCode);
    }

    [Fact]
    public async Task Update_subscription_of_another_user_returns_404()
    {
        var clientA = await CreateSignedInClientAsync();
        var clientB = await CreateSignedInClientAsync();
        var url = await CreateSubscriptionAsync(clientA);

        var res = await clientB.PutAsJsonAsync(url, NewSubscription("Hacked"));

        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);

        // A's subscription has not changed
        var subscription = await clientA.GetFromJsonAsync<SubscriptionDto>(url);
        Assert.Equal("Netflix", subscription!.Name);
    }

    [Fact]
    public async Task Delete_subscription_of_another_user_returns_404()
    {
        var clientA = await CreateSignedInClientAsync();
        var clientB = await CreateSignedInClientAsync();
        var url = await CreateSubscriptionAsync(clientA);

        var res = await clientB.DeleteAsync(url);

        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);

        // A's subscription is still there
        var resA = await clientA.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, resA.StatusCode);
    }

    // Creates a "Netflix" subscription and returns its address, e.g. /api/subscriptions/1
    private static async Task<Uri> CreateSubscriptionAsync(HttpClient client)
    {
        var res = await client.PostAsJsonAsync("/api/subscriptions", NewSubscription("Netflix"));
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);

        return res.Headers.Location!;
    }

    private static SubscriptionWriteDto NewSubscription(string name)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        return new SubscriptionWriteDto
        {
            Name = name,
            Price = 9.99m,
            Currency = "EUR",
            StartDate = today,
            NextBillingDate = today.AddMonths(1)
        };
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
