using FluentValidation;
using Pare.Application.Subscriptions.DTOs;
using Pare.Domain.Enums;
using Pare.Application.Services;

namespace Pare.Application.Subscriptions.Validators;

public sealed class SubscriptionWriteDtoValidator : AbstractValidator<SubscriptionWriteDto>
{
    public SubscriptionWriteDtoValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Name is required")
            .MaximumLength(100).WithMessage("Name cannot exceed 100 characters");

        // 0 is allowed: a free plan, or a gift that runs out
        RuleFor(x => x.Price)
            .GreaterThanOrEqualTo(0).WithMessage("Price cannot be negative")
            .LessThanOrEqualTo(1000000).WithMessage("Price is unrealistically high")
            .PrecisionScale(12, 2, true).WithMessage("Price can have at most 2 decimal places");

        RuleFor(x => x.Currency)
            .NotEmpty().WithMessage("Currency is required")
            .Length(3).WithMessage("Currency must be a 3-letter code (e.g. EUR)");

        // The dates come from the user's calendar, which can be a day ahead of or behind the
        // UTC date (UTC-12 to UTC+14): in Vienna it is already tomorrow from 23:00 UTC. So
        // "today" is allowed a day of slack each way, or a start date of today would be
        // refused just after midnight in Europe.
        // An active subscription has a payment ahead. One that has stopped (it ended, or was
        // cancelled) keeps the date of its last payment, which is in the past.
        // An approximate date stays while its window is open, so it may be that much further back
        RuleFor(x => x.NextBillingDate)
            .GreaterThanOrEqualTo(x => UtcToday().AddDays(-1 - x.DateFlexDays))
            .When(x => x.Status == Status.Active)
            .WithMessage("Next billing date cannot be in the past");
        RuleFor(x => x.NextBillingDate)
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("Next billing date cannot be earlier than the start date");

        RuleFor(x => x.StartDate)
            .NotEmpty().WithMessage("Start date is required")
            .LessThanOrEqualTo(x => UtcToday().AddDays(1))
            .WithMessage("Start date cannot be in the future");

        // The trial starts on the start date and ends on the first payment
        RuleFor(x => x.TrialEndsOn)
            .GreaterThan(x => x.StartDate)
            .When(x => x.TrialEndsOn is not null)
            .WithMessage("The free trial must end after the start date");
        RuleFor(x => x.NextBillingDate)
            .GreaterThanOrEqualTo(x => x.TrialEndsOn!.Value)
            .When(x => x.TrialEndsOn is not null)
            .WithMessage("The first payment cannot be before the free trial ends");

        RuleFor(x => x.EndsOn)
            .GreaterThanOrEqualTo(x => x.TrialEndsOn ?? x.StartDate)
            .When(x => x.EndsOn is not null)
            .WithMessage("The end date cannot be before the first payment");
        RuleFor(x => x.Status)
            .NotEqual(Status.Active)
            .When(x => x.EndsOn is not null && x.EndsOn < UtcToday().AddDays(-1))
            .WithMessage("A subscription that has ended cannot be active");

        RuleFor(x => x.DateFlexDays)
            .InclusiveBetween(0, ReminderService.MaxDateFlexDays)
            .WithMessage($"The date can be off by 0 to {ReminderService.MaxDateFlexDays} days");

        RuleFor(x => x.ServiceUrl)
            .MaximumLength(200).WithMessage("Service URL cannot exceed 200 characters");
    }

    private static DateOnly UtcToday() => DateOnly.FromDateTime(DateTime.UtcNow);
}
