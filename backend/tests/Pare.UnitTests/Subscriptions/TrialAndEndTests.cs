using FluentAssertions;
using FluentValidation.TestHelper;
using Pare.Application.Services;
using Pare.Application.Subscriptions.DTOs;
using Pare.Application.Subscriptions.Validators;
using Pare.Domain.Entities;
using Pare.Domain.Enums;
using UserEntity = Pare.Domain.Entities.User;

namespace Pare.UnitTests.Subscriptions;

public sealed class TrialAndEndTests
{
    // Payments

    [Fact]
    public void WithATrial_PaymentsAreCountedFromTheTrialEnd()
    {
        // A 2-week trial from 3 Dec: free until 17 Dec, then monthly on the 17th
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Monthly,
            StartDate = new DateOnly(2026, 12, 3),
            TrialEndsOn = new DateOnly(2026, 12, 17),
            NextBillingDate = new DateOnly(2026, 12, 17)
        };

        subscription.IsInTrial(new DateOnly(2026, 12, 10)).Should().BeTrue();
        subscription.IsInTrial(new DateOnly(2026, 12, 17)).Should().BeFalse();

        subscription.RenewIfPast(new DateOnly(2026, 12, 18)).Should().BeTrue();
        subscription.NextBillingDate.Should().Be(new DateOnly(2027, 1, 17));
    }

    [Fact]
    public void PastItsEnd_ItStops_AndKeepsTheLastPaymentDate()
    {
        // Three monthly payments: 10 Oct, 10 Nov, 10 Dec
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Monthly,
            Status = Status.Active,
            StartDate = new DateOnly(2026, 10, 10),
            EndsOn = new DateOnly(2026, 12, 10),
            NextBillingDate = new DateOnly(2026, 12, 10)
        };

        subscription.RenewIfPast(new DateOnly(2026, 12, 10)).Should().BeFalse(); // the last payment day itself

        subscription.RenewIfPast(new DateOnly(2026, 12, 11)).Should().BeTrue();
        subscription.Status.Should().Be(Status.Cancelled);
        subscription.NextBillingDate.Should().Be(new DateOnly(2026, 12, 10));
    }

    [Fact]
    public void BeforeItsEnd_ItRenewsAsUsual()
    {
        var subscription = new Subscription
        {
            BillingCycle = BillingCycle.Monthly,
            Status = Status.Active,
            StartDate = new DateOnly(2026, 10, 10),
            EndsOn = new DateOnly(2027, 3, 1),
            NextBillingDate = new DateOnly(2026, 12, 10)
        };

        subscription.RenewIfPast(new DateOnly(2026, 12, 11)).Should().BeTrue();
        subscription.Status.Should().Be(Status.Active);
        subscription.NextBillingDate.Should().Be(new DateOnly(2027, 1, 10));
    }

    // Reminders

    [Fact]
    public void AFreePayment_GetsNoReminder()
    {
        var user = new UserEntity { TimeZone = "Europe/Vienna", ReminderDaysBefore = 3, ReminderHour = 9 };
        var subscription = new Subscription { Price = 0, NextBillingDate = new DateOnly(2026, 12, 7), User = user };
        var nineInVienna = new DateTimeOffset(2026, 12, 4, 8, 0, 0, TimeSpan.Zero);

        ReminderService.IsDue(subscription, nineInVienna).Should().BeFalse();

        subscription.Price = 1;
        ReminderService.IsDue(subscription, nineInVienna).Should().BeTrue();
    }

    // What the form may send

    private readonly SubscriptionWriteDtoValidator _validator = new();
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    private static SubscriptionWriteDto Valid() => new()
    {
        Name = "Nitro",
        Price = 9.99m,
        Currency = "EUR",
        BillingCycle = BillingCycle.Monthly,
        Status = Status.Active,
        StartDate = Today,
        TrialEndsOn = Today.AddDays(14),
        NextBillingDate = Today.AddDays(14),
    };

    [Fact]
    public void ATrialEndingOnTheFirstPayment_IsValid()
    {
        _validator.TestValidate(Valid()).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void ATrialEndingOnItsStartDay_IsRefused()
    {
        var dto = Valid();
        dto.TrialEndsOn = dto.StartDate;

        _validator.TestValidate(dto).ShouldHaveValidationErrorFor(x => x.TrialEndsOn);
    }

    [Fact]
    public void AFirstPaymentInsideTheTrial_IsRefused()
    {
        var dto = Valid();
        dto.NextBillingDate = Today.AddDays(7);

        _validator.TestValidate(dto).ShouldHaveValidationErrorFor(x => x.NextBillingDate);
    }

    [Fact]
    public void AnEndBeforeTheFirstPayment_IsRefused()
    {
        var dto = Valid();
        dto.EndsOn = Today.AddDays(7);

        _validator.TestValidate(dto).ShouldHaveValidationErrorFor(x => x.EndsOn);
    }

    [Fact]
    public void AnEndedSubscription_KeepsItsLastPaymentInThePast_ButCannotBeActive()
    {
        var dto = Valid();
        dto.TrialEndsOn = null;
        dto.StartDate = Today.AddMonths(-3);
        dto.EndsOn = Today.AddMonths(-1);
        dto.NextBillingDate = Today.AddMonths(-1);

        _validator.TestValidate(dto).ShouldHaveValidationErrorFor(x => x.Status);

        dto.Status = Status.Cancelled;
        _validator.TestValidate(dto).ShouldNotHaveAnyValidationErrors();
    }
}
