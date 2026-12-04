using MediatR;
using Pare.Application.Exceptions;
using Pare.Application.Interfaces;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Commands.UpdateUserReminders;

public sealed class UpdateUserRemindersHandler(IUserRepository repo)
        : IRequestHandler<UpdateUserRemindersCommand, UpdateRemindersDto>
{
    private readonly IUserRepository _repo = repo;

    public async Task<UpdateRemindersDto> Handle(UpdateUserRemindersCommand command, CancellationToken ct)
    {
        var existing = await _repo.GetByIdAsync(command.Id, ct) ?? throw new NotFoundException("User not found");

        existing.ReminderDaysBefore = command.Update.DaysBefore;
        existing.ReminderHour = command.Update.Hour;
        await _repo.UpdateAsync(existing, ct);

        return command.Update;
    }
}
