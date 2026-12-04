using FluentValidation;
using Pare.Application.Subscriptions.DTOs;

namespace Pare.Application.Subscriptions.Validators;

public sealed class SubscriptionWriteDtoValidator : AbstractValidator<SubscriptionWriteDto>
{
    public SubscriptionWriteDtoValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Name is required")
            .MaximumLength(100).WithMessage("Name cannot exceed 100 characters");

        RuleFor(x => x.Price)
            .GreaterThan(0).WithMessage("Price must be greater than 0")
            .LessThanOrEqualTo(1000000).WithMessage("Price is unrealistically high")
            .PrecisionScale(12, 2, true).WithMessage("Price can have at most 2 decimal places");

        RuleFor(x => x.Currency)
            .NotEmpty().WithMessage("Currency is required")
            .Length(3).WithMessage("Currency must be a 3-letter code (e.g. EUR)");

        // The dates come from the user's calendar, which can be a day ahead of or behind the
        // UTC date (UTC-12 to UTC+14): in Vienna it is already tomorrow from 23:00 UTC. So
        // "today" is allowed a day of slack each way, or a start date of today would be
        // refused just after midnight in Europe.
        RuleFor(x => x.NextBillingDate)
            .GreaterThanOrEqualTo(x => UtcToday().AddDays(-1))
            .WithMessage("Next billing date cannot be in the past")
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("Next billing date cannot be earlier than the start date");

        RuleFor(x => x.StartDate)
            .NotEmpty().WithMessage("Start date is required")
            .LessThanOrEqualTo(x => UtcToday().AddDays(1))
            .WithMessage("Start date cannot be in the future");

        RuleFor(x => x.ServiceUrl)
            .MaximumLength(200).WithMessage("Service URL cannot exceed 200 characters");
    }

    private static DateOnly UtcToday() => DateOnly.FromDateTime(DateTime.UtcNow);
}
