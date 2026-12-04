using FluentValidation;
using Pare.Application.Services;

namespace Pare.Application.User.Commands.UpdateUserReminders;

public sealed class UpdateUserRemindersCommandValidator : AbstractValidator<UpdateUserRemindersCommand>
{
    public UpdateUserRemindersCommandValidator()
    {
        RuleFor(x => x.Update.DaysBefore)
            .InclusiveBetween(1, ReminderService.MaxDaysBefore)
            .WithMessage($"Reminders can come 1 to {ReminderService.MaxDaysBefore} days before a payment");

        RuleFor(x => x.Update.Hour)
            .InclusiveBetween(0, 23).WithMessage("Hour must be between 0 and 23");
    }
}
