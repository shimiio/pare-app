using FluentAssertions;
using Pare.Domain.Entities;
using Pare.Domain.Enums;

namespace Pare.UnitTests.Subscriptions;

public sealed class RenewIfPastTests
{
    private static Subscription Monthly(DateOnly start, DateOnly next) => new()
    {
        BillingCycle = BillingCycle.Monthly,
        StartDate = start,
        NextBillingDate = next
    };

    [Fact]
    public void OnThePaymentDay_TheDateStays()
    {
        var subscription = Monthly(new DateOnly(2026, 1, 15), new DateOnly(2026, 12, 15));

        subscription.RenewIfPast(new DateOnly(2026, 12, 15)).Should().BeFalse();
        subscription.NextBillingDate.Should().Be(new DateOnly(2026, 12, 15));
    }

    [Fact]
    public void TheDayAfter_MovesToTheNextPayment()
    {
        var subscription = Monthly(new DateOnly(2026, 1, 15), new DateOnly(2026, 12, 15));

        subscription.RenewIfPast(new DateOnly(2026, 12, 16)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2027, 1, 15));
    }

    [Fact]
    public void AfterMissedCycles_CatchesUpAtOnce()
    {
        // The job did not run for three months (server down)
        var subscription = Monthly(new DateOnly(2026, 1, 15), new DateOnly(2026, 9, 15));

        subscription.RenewIfPast(new DateOnly(2026, 12, 4)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2026, 12, 15));
    }

    [Fact]
    public void WhenTheNewDateIsToday_ItIsKept()
    {
        // Missed since November; today is the next payment day, so it stays "today"
        var subscription = Monthly(new DateOnly(2026, 1, 15), new DateOnly(2026, 11, 15));

        subscription.RenewIfPast(new DateOnly(2026, 12, 15)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2026, 12, 15));
    }
}
