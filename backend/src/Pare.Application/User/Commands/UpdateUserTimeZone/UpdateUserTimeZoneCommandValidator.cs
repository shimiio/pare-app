using FluentValidation;

namespace Pare.Application.User.Commands.UpdateUserTimeZone;

public sealed class UpdateUserTimeZoneCommandValidator : AbstractValidator<UpdateUserTimeZoneCommand>
{
    public UpdateUserTimeZoneCommandValidator()
    {
        RuleFor(x => x.Update.TimeZone)
            .NotEmpty().WithMessage("Time zone is required")
            .MaximumLength(64).WithMessage("Time zone is too long")
            .Must(BeKnownIanaZone).WithMessage("Unknown time zone");
    }

    // An IANA id ("Europe/Vienna", what browsers report) that this server knows. The second
    // check turns away Windows ids ("W. Europe Standard Time"), which the lookup also accepts
    // but the browser could not show.
    private static bool BeKnownIanaZone(string id) =>
        TimeZoneInfo.TryFindSystemTimeZoneById(id, out _)
        && TimeZoneInfo.TryConvertIanaIdToWindowsId(id, out _);
}
