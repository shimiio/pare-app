using Pare.Domain.Entities;
using Pare.Domain.Enums;

namespace Pare.Application.User.Commands.StartDemo;

// The subscriptions a demo account starts with. Every date is counted from today, so the
// demo looks alive on any day: a payment due in two days, a few in the next 30 days, peel
// bars at different stages, and months of history for "paid so far".
public static class DemoSeed
{
    private sealed record Seed(
        string Name, decimal Price, string Currency, BillingCycle Cycle, Status Status,
        string Url, int DueInDays, int CyclesPaid);

    // Several currencies and all four cycles, so conversion and the cycle split have something to show
    private static readonly Seed[] Seeds =
    [
        new("Netflix",         13.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "netflix.com",    2,   14),
        new("Weekend paper",   3.50m,   "GBP", BillingCycle.Weekly,               Status.Active,    "",               4,   30),
        new("Gym",             29.90m,  "EUR", BillingCycle.EveryTwentyEightDays, Status.Active,    "",               6,   10),
        new("Spotify",         10.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "spotify.com",    9,   26),
        new("Disney+",         9.99m,   "EUR", BillingCycle.Monthly,              Status.Cancelled, "disneyplus.com", 11,  6),
        new("iCloud+",         2.99m,   "EUR", BillingCycle.Monthly,              Status.Active,    "icloud.com",     13,  20),
        new("ChatGPT Plus",    20.00m,  "USD", BillingCycle.Monthly,              Status.Active,    "chatgpt.com",    17,  8),
        new("Xbox Game Pass",  14.99m,  "EUR", BillingCycle.Monthly,              Status.Paused,    "xbox.com",       20,  3),
        new("YouTube Premium", 12.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "youtube.com",    24,  5),
        new("GitHub Copilot",  100.00m, "USD", BillingCycle.Yearly,               Status.Active,    "github.com",     61,  1),
        new("Duolingo",        89.99m,  "EUR", BillingCycle.Yearly,               Status.Active,    "duolingo.com",   200, 2),
    ];

    public static List<Subscription> Create(DateOnly today) => [.. Seeds.Select(seed => Build(seed, today))];

    private static Subscription Build(Seed seed, DateOnly today)
    {
        // Start CyclesPaid cycles before the wanted payment day, so that day is the next payment
        var due = today.AddDays(seed.DueInDays);
        var start = seed.Cycle switch
        {
            BillingCycle.Monthly => due.AddMonths(-seed.CyclesPaid),
            BillingCycle.Yearly => due.AddYears(-seed.CyclesPaid),
            BillingCycle.Weekly => due.AddDays(-7 * seed.CyclesPaid),
            BillingCycle.EveryTwentyEightDays => due.AddDays(-28 * seed.CyclesPaid),
            _ => throw new ArgumentOutOfRangeException(nameof(seed), seed.Cycle, "Unknown billing cycle")
        };

        var subscription = new Subscription
        {
            Name = seed.Name,
            Price = seed.Price,
            Currency = seed.Currency,
            BillingCycle = seed.Cycle,
            Status = seed.Status,
            ServiceUrl = seed.Url,
            StartDate = start,
        };

        // The same rule the app uses everywhere (a payment due today still counts as the next one),
        // so a start on the 31st lands where the app itself would put the payment
        subscription.NextBillingDate = subscription.CalculateNextBillingDate(after: today.AddDays(-1));
        return subscription;
    }
}
