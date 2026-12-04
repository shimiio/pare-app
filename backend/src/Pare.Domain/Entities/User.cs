namespace Pare.Domain.Entities;

public sealed class User
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsEmailVerified { get; set; } = false;
    public DateTime? LastVerificationRequestAtUtc { get; set; }
    public string Currency { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;

    // Set only for a demo account (a visitor trying the app without signing up): when it is
    // deleted. Null for every real account, so one column is both the flag and the deadline.
    public DateTime? DemoExpiresAtUtc { get; set; }
    public bool IsDemo => DemoExpiresAtUtc is not null;

    // The user's time zone as an IANA id ("Europe/Vienna"), taken from their browser. Null until
    // the app has sent it: accounts from before time zones existed, until their next visit.
    public string? TimeZone { get; set; }

    // When the reminder email comes: so many days before a payment, at this hour of the user's day
    public int ReminderDaysBefore { get; set; } = 3;
    public int ReminderHour { get; set; } = 9;

    // Where the app ran before it knew time zones, so the fallback for an account without one
    public const string DefaultTimeZone = "Europe/Vienna";

    // The user's own clock: their date and hour right now. Every job decision ("is the payment
    // day over?", "is it reminder time?") is made on this, not on the server's UTC date.
    public DateTime LocalNow(DateTimeOffset utcNow)
    {
        var zone = (TimeZone is not null && TimeZoneInfo.TryFindSystemTimeZoneById(TimeZone, out var own))
            ? own
            : TimeZoneInfo.FindSystemTimeZoneById(DefaultTimeZone);

        return TimeZoneInfo.ConvertTime(utcNow, zone).DateTime;
    }

    public ICollection<Subscription> Subscriptions { get; set; } = [];
    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
