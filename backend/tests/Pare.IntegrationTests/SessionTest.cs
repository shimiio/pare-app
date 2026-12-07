using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace Pare.IntegrationTests;

// The refresh cookie is sent by hand here: a test can then use an old cookie again,
// like someone who stole it would
[Collection("Api")]
public sealed class SessionTest(ApiFactory factory)
{
    [Fact]
    public async Task Refresh_gives_new_cookie_that_stops_working_after_logout()
    {
        var registered = await RegisterAsync($"{Guid.NewGuid()}@test.com");
        var oldCookie = GetCookie(registered);

        var refreshed = await PostWithCookieAsync("/api/auth/refresh", oldCookie);
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        var newCookie = GetCookie(refreshed);
        Assert.NotEqual(oldCookie, newCookie);

        var logout = await PostWithCookieAsync("/api/auth/logout", newCookie);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var afterLogout = await PostWithCookieAsync("/api/auth/refresh", newCookie);
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task Change_password_signs_out_other_devices()
    {
        // One account on two devices: registered on the laptop, then signed in on the phone
        var email = $"{Guid.NewGuid()}@test.com";
        var laptop = await RegisterAsync(email);
        var phone = await factory.CreateClient().PostAsJsonAsync("/api/auth/login",
            new { email, password = "Password1" });
        Assert.Equal(HttpStatusCode.OK, phone.StatusCode);

        // The laptop changes the password
        var auth = await laptop.Content.ReadFromJsonAsync<AuthResponse>();
        var request = new HttpRequestMessage(HttpMethod.Patch, "/api/user/change-password")
        {
            Content = JsonContent.Create(new { currentPassword = "Password1", newPassword = "Password2" })
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", auth!.JwtToken);
        request.Headers.Add("Cookie", GetCookie(laptop));
        var changed = await factory.CreateClient().SendAsync(request);
        Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);

        // The laptop stays signed in, the phone does not
        var laptopRefresh = await PostWithCookieAsync("/api/auth/refresh", GetCookie(laptop));
        var phoneRefresh = await PostWithCookieAsync("/api/auth/refresh", GetCookie(phone));
        Assert.Equal(HttpStatusCode.OK, laptopRefresh.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, phoneRefresh.StatusCode);
    }

    private async Task<HttpResponseMessage> RegisterAsync(string email)
    {
        var res = await factory.CreateClient().PostAsJsonAsync("/api/auth/register",
            new { name = "Test", email, password = "Password1" });
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);

        return res;
    }

    private async Task<HttpResponseMessage> PostWithCookieAsync(string url, string cookie)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Add("Cookie", cookie);

        return await factory.CreateClient().SendAsync(request);
    }

    // "refreshToken=abc; expires=...; httponly" -> "refreshToken=abc"
    private static string GetCookie(HttpResponseMessage res)
        => res.Headers.GetValues("Set-Cookie").Single().Split(';')[0];

    private sealed record AuthResponse(string JwtToken);
}
