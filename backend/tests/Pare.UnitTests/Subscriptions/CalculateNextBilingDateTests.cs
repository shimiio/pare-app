using FluentAssertions;
using Pare.Domain.Enums;
using Pare.Domain.Entities;

namespace Pare.UnitTests.Subscriptions;

public sealed class CalculateNextBilingDateTests
{
    [Fact]
    public void CalculateNextBillingDate_WhenMonthly_ShouldAddOneMonth()
    {
        var startDate = new DateOnly(2020, 1, 1);

        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Monthly,
            NextBillingDate = startDate
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(startDate.AddMonths(1));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenYearly_ShouldAddOneYear()
    {
        var startDate = new DateOnly(2020, 1, 1);

        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Yearly,
            NextBillingDate = startDate
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(startDate.AddYears(1));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenWeekly_ShouldAddOneWeek()
    {
        var startDate = new DateOnly(2020, 1, 1);

        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Weekly,
            NextBillingDate = startDate
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(startDate.AddDays(7));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenEveryTwentyEightDays_ShouldAdd28Days()
    {
        var startDate = new DateOnly(2020, 1, 1);

        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.EveryTwentyEightDays,
            NextBillingDate = startDate
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(new DateOnly(2020, 1, 29));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenDefault_ShouldNotChangeDate()
    {
        var startDate = new DateOnly(2020, 1, 1);

        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = (BillingCycle)99,
            NextBillingDate = startDate
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(startDate);
    }

    [Fact]
    public void CalculateNextBillingDate_WhenStartedOnThe31st_ShouldKeepTheDayAfterFebruary()
    {
        // Arrange: started 31 Jan, the February payment (clamped to the 28th) just happened
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Monthly,
            StartDate = new DateOnly(2027, 1, 31),
            NextBillingDate = new DateOnly(2027, 2, 28)
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert: back on the 31st, not 28 March
        result.Should().Be(new DateOnly(2027, 3, 31));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenSeveralCyclesWereMissed_ShouldCatchUpPastToday()
    {
        // Arrange: the job did not run for three weeks
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Weekly,
            StartDate = new DateOnly(2026, 11, 2),
            NextBillingDate = new DateOnly(2026, 11, 9)
        };

        // Act
        var result = subscription.CalculateNextBillingDate(after: new DateOnly(2026, 12, 1));

        // Assert
        result.Should().Be(new DateOnly(2026, 12, 7));
    }

    [Fact]
    public void CalculateNextBillingDate_WhenYearlyFrom29February_ShouldUse28FebruaryAndComeBack()
    {
        // Arrange
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Yearly,
            StartDate = new DateOnly(2024, 2, 29),
            NextBillingDate = new DateOnly(2027, 2, 28)
        };

        // Act
        var result = subscription.CalculateNextBillingDate();

        // Assert
        result.Should().Be(new DateOnly(2028, 2, 29));
    }
}
