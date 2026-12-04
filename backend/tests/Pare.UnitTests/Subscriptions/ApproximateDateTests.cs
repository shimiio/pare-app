using FluentAssertions;
using Pare.Application.Emails;
using Pare.Application.Services;
using Pare.Domain.Entities;
using Pare.Domain.Enums;
using UserEntity = Pare.Domain.Entities.User;

namespace Pare.UnitTests.Subscriptions;

// A date that moves on the service's side: "around the 15th, give or take 2 days"
public sealed class ApproximateDateTests
{
    private static Subscription Monthly(int flex) => new()
    {
        Name = "Hetzner",
        Price = 7.50m,
        Currency = "EUR",
        BillingCycle = BillingCycle.Monthly,
        Status = Status.Active,
        StartDate = new DateOnly(2026, 1, 15),
        NextBillingDate = new DateOnly(2026, 12, 15),
        DateFlexDays = flex
    };

    [Fact]
    public void TheDateStays_UntilTheWholeWindowHasPassed()
    {
        var subscription = Monthly(flex: 2);

        // The charge may still come on the 16th or 17th
        subscription.RenewIfPast(new DateOnly(2026, 12, 16)).Should().BeFalse();
        subscription.RenewIfPast(new DateOnly(2026, 12, 17)).Should().BeFalse();

        subscription.RenewIfPast(new DateOnly(2026, 12, 18)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2027, 1, 15));
    }

    [Fact]
    public void AfterMissedCycles_ItLandsOnThePaymentStillInItsWindow()
    {
        var subscription = Monthly(flex: 2);
        subscription.NextBillingDate = new DateOnly(2026, 10, 15);

        // On 16 Jan the 15 Jan payment is still in its window
        subscription.RenewIfPast(new DateOnly(2027, 1, 16)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2027, 1, 15));
    }

    [Fact]
    public void TheReminderComesBeforeTheEarliestDay()
    {
        var user = new UserEntity { TimeZone = "Europe/Vienna", ReminderDaysBefore = 3, ReminderHour = 9 };
        var subscription = Monthly(flex: 2);
        subscription.User = user;

        // 3 days before the 13th, the earliest it can come: the 10th
        ReminderService.IsDue(subscription, new DateTimeOffset(2026, 12, 10, 8, 0, 0, TimeSpan.Zero)).Should().BeTrue();
        ReminderService.IsDue(subscription, new DateTimeOffset(2026, 12, 12, 8, 0, 0, TimeSpan.Zero)).Should().BeFalse();
    }

    [Fact]
    public void TheEmailSaysAround()
    {
        var email = EmailTemplates.Reminder("Pavlo", "p@example.test", [Monthly(flex: 2)],
            new DateOnly(2026, 12, 10), "https://app.test", "https://app.test/unsubscribe?token=t");

        email.Subject.Should().StartWith("Hetzner renews around 15 Dec");
        email.Text.Should().StartWith("In 3 days:").And.Contain("give or take 2 days");
    }

    [Fact]
    public void PaymentsOnDifferentDays_GetADateEach()
    {
        var exact = Monthly(flex: 0);
        exact.Name = "Netflix";
        exact.NextBillingDate = new DateOnly(2026, 12, 13);

        var email = EmailTemplates.Reminder("Pavlo", "p@example.test", [Monthly(flex: 2), exact],
            new DateOnly(2026, 12, 10), "https://app.test", "https://app.test/unsubscribe?token=t");

        email.Subject.Should().StartWith("2 subscriptions renew soon");
        email.Text.Should().Contain("on 13 Dec").And.Contain("around 15 Dec");
    }
}
