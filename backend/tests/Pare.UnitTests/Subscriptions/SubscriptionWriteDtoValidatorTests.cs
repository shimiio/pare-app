using FluentValidation.TestHelper;
using Pare.Application.Subscriptions.DTOs;
using Pare.Application.Subscriptions.Validators;

namespace Pare.UnitTests.Subscriptions;

public sealed class SubscriptionWriteDtoValidatorTests
{
    private readonly SubscriptionWriteDtoValidator _validator = new();

    [Fact]
    public void Validate_WithValidDto_ShouldHaveNoErrors()
    {
        DateOnly startDate = DateOnly.FromDateTime(DateTime.UtcNow);
        DateOnly nextBillingDate = startDate.AddMonths(1);

        // Arrange
        var dto = new SubscriptionWriteDto
        {
            Name = "sub",
            Price = 9.99M,
            Currency = "EUR",
            BillingCycle = Domain.Enums.BillingCycle.Monthly,
            Status = Domain.Enums.Status.Active,
            NextBillingDate = nextBillingDate,
            StartDate = startDate,
            ServiceUrl = "sub.com"
        };

        // Act
        var result = _validator.TestValidate(dto);

        // Assert
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void Validate_WithEmptyName_ShouldHaveNameError()
    {
        // Arrange
        var dto = new SubscriptionWriteDto
        {
            Name = "",
        };

        // Act
        var result = _validator.TestValidate(dto);

        // Assert
        result.ShouldHaveValidationErrorFor(s => s.Name);
    }

    [Fact]
    public void Validate_WithZeroPrice_ShouldHaveNoPriceError()
    {
        // A free plan, or a gift that runs out
        var dto = new SubscriptionWriteDto { Price = 0 };

        var result = _validator.TestValidate(dto);

        result.ShouldNotHaveValidationErrorFor(s => s.Price);
    }

    [Fact]
    public void Validate_WithNegativePrice_ShouldHavePriceError()
    {
        var dto = new SubscriptionWriteDto { Price = -1 };

        var result = _validator.TestValidate(dto);

        result.ShouldHaveValidationErrorFor(s => s.Price);
    }

    [Fact]
    public void Validate_WithThreeDecimalPrice_ShouldHavePriceError()
    {
        // Arrange
        var dto = new SubscriptionWriteDto
        {
            Price = 9.999M,
        };

        // Act
        var result = _validator.TestValidate(dto);

        // Assert
        result.ShouldHaveValidationErrorFor(s => s.Price);
    }

    [Fact]
    public void Validate_WithTrailingZeroPrice_ShouldHaveNoPriceError()
    {
        // Arrange
        var dto = new SubscriptionWriteDto
        {
            Price = 9.990M,
        };

        // Act
        var result = _validator.TestValidate(dto);

        // Assert
        result.ShouldNotHaveValidationErrorFor(s => s.Price);
    }

    [Fact]
    public void Validate_WithPastNextBillingDate_ShouldHaveError()
    {
        // Two days back: one day back can still be "today" somewhere west of UTC
        DateOnly pastDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-2);

        // Arrange
        var dto = new SubscriptionWriteDto
        {
            NextBillingDate = pastDate,
        };

        // Act
        var result = _validator.TestValidate(dto);

        // Assert
        result.ShouldHaveValidationErrorFor(s => s.NextBillingDate);
    }

    [Fact]
    public void Validate_WithDatesOneDayOffUtc_ShouldHaveNoDateErrors()
    {
        // Just after midnight in Vienna the user's today is tomorrow in UTC; in New York in
        // the evening it is yesterday in UTC. Both are a valid "today" for the user.
        DateOnly utcToday = DateOnly.FromDateTime(DateTime.UtcNow);

        var aheadOfUtc = new SubscriptionWriteDto { StartDate = utcToday.AddDays(1), NextBillingDate = utcToday.AddDays(1) };
        var behindUtc = new SubscriptionWriteDto { StartDate = utcToday.AddDays(-1), NextBillingDate = utcToday.AddDays(-1) };

        var ahead = _validator.TestValidate(aheadOfUtc);
        var behind = _validator.TestValidate(behindUtc);

        ahead.ShouldNotHaveValidationErrorFor(s => s.StartDate);
        ahead.ShouldNotHaveValidationErrorFor(s => s.NextBillingDate);
        behind.ShouldNotHaveValidationErrorFor(s => s.StartDate);
        behind.ShouldNotHaveValidationErrorFor(s => s.NextBillingDate);
    }

    [Fact]
    public void Validate_WithStartDateTwoDaysAhead_ShouldHaveError()
    {
        var dto = new SubscriptionWriteDto
        {
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(2),
        };

        var result = _validator.TestValidate(dto);

        result.ShouldHaveValidationErrorFor(s => s.StartDate);
    }
}
