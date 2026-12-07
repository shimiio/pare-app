using Pare.Domain.Entities;
using Pare.Domain.Enums;

namespace Pare.Application.User.Commands.StartDemo;

// The subscriptions a demo account starts with. Every date is counted from today, so the
// demo looks alive on any day: a payment due in two days, a few in the next 30 days, peel
// bars at different stages, and months of history for "paid so far". Between them they show
// every kind of subscription the app knows: each cycle, several currencies, paused and
// cancelled ones, a free trial, one that ends, a free plan and an approximate date.
public static class DemoSeed
{
    private sealed record Seed(
        string Name, decimal Price, string Currency, BillingCycle Cycle, Status Status,
        string Url, int DueInDays, int CyclesPaid,
        int? TrialDays = null,      // in a free trial this long, ending on the due day
        int? Payments = null,       // ends after this many payments
        int FlexDays = 0);          // the charge lands give or take this many days

    private static readonly Seed[] Seeds =
    [
        new("Netflix",         13.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "netflix.com",    2,   14),
        new("Weekend paper",   3.50m,   "GBP", BillingCycle.Weekly,               Status.Active,    "",               4,   30),
        new("Discord Nitro",   9.99m,   "EUR", BillingCycle.Monthly,              Status.Active,    "discord.com",    5,   0, TrialDays: 14),
        new("Gym",             29.90m,  "EUR", BillingCycle.EveryTwentyEightDays, Status.Active,    "",               6,   10),
        new("Spotify",         10.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "open.spotify.com", 9,   26),
        new("Disney+",         9.99m,   "EUR", BillingCycle.Monthly,              Status.Cancelled, "disneyplus.com", 11,  6),
        new("Spanish course",  49.00m,  "EUR", BillingCycle.Monthly,              Status.Active,    "",               12,  4,  Payments: 6),
        new("iCloud+",         2.99m,   "EUR", BillingCycle.Monthly,              Status.Active,    "icloud.com",     13,  20),
        new("Hetzner Cloud",   7.50m,   "EUR", BillingCycle.Monthly,              Status.Active,    "hetzner.com",    15,  18, FlexDays: 2),
        new("ChatGPT Plus",    20.00m,  "USD", BillingCycle.Monthly,              Status.Active,    "chatgpt.com",    17,  8),
        new("Notion",          0m,      "EUR", BillingCycle.Monthly,              Status.Active,    "notion.so",      19,  12),
        new("Xbox Game Pass",  14.99m,  "EUR", BillingCycle.Monthly,              Status.Paused,    "xbox.com",       20,  3),
        new("YouTube Premium", 12.99m,  "EUR", BillingCycle.Monthly,              Status.Active,    "youtube.com",    24,  5),
        new("GitHub Copilot",  100.00m, "USD", BillingCycle.Yearly,               Status.Active,    "github.com",     61,  1),
        new("Duolingo",        89.99m,  "EUR", BillingCycle.Yearly,               Status.Active,    "duolingo.com",   200, 2),
    ];

    public static List<Subscription> Create(DateOnly today) => [.. Seeds.Select(seed => Build(seed, today))];

    private static Subscription Build(Seed seed, DateOnly today)
    {
        var due = today.AddDays(seed.DueInDays);

        // A trial began TrialDays before its first payment; any other subscription started
        // CyclesPaid cycles before the wanted payment day, so that day is the next payment
        DateOnly? trialEndsOn = seed.TrialDays is null ? null : due;
        var start = seed.TrialDays is int trialDays ? due.AddDays(-trialDays) : Step(due, seed.Cycle, -seed.CyclesPaid);
        var firstPayment = trialEndsOn ?? start;

        var subscription = new Subscription
        {
            Name = seed.Name,
            Price = seed.Price,
            Currency = seed.Currency,
            BillingCycle = seed.Cycle,
            Status = seed.Status,
            ServiceUrl = seed.Url,
            StartDate = start,
            TrialEndsOn = trialEndsOn,
            EndsOn = seed.Payments is int payments ? Step(firstPayment, seed.Cycle, payments - 1) : null,
            DateFlexDays = seed.FlexDays,
        };

        // The same rule the app uses everywhere (a payment due today still counts as the next one),
        // so a start on the 31st lands where the app itself would put the payment
        subscription.NextBillingDate = subscription.CalculateNextBillingDate(after: today.AddDays(-1));
        return subscription;
    }

    // A date moved by whole cycles (negative: back)
    private static DateOnly Step(DateOnly date, BillingCycle cycle, int cycles) => cycle switch
    {
        BillingCycle.Monthly => date.AddMonths(cycles),
        BillingCycle.Yearly => date.AddYears(cycles),
        BillingCycle.Weekly => date.AddDays(7 * cycles),
        BillingCycle.EveryTwentyEightDays => date.AddDays(28 * cycles),
        _ => throw new ArgumentOutOfRangeException(nameof(cycle), cycle, "Unknown billing cycle")
    };
}
