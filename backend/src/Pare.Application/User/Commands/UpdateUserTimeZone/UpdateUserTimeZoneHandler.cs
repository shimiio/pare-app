using MediatR;
using Pare.Application.Exceptions;
using Pare.Application.Interfaces;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Commands.UpdateUserTimeZone;

public sealed class UpdateUserTimeZoneHandler(IUserRepository repo)
        : IRequestHandler<UpdateUserTimeZoneCommand, UpdateTimeZoneDto>
{
    private readonly IUserRepository _repo = repo;

    public async Task<UpdateTimeZoneDto> Handle(UpdateUserTimeZoneCommand command, CancellationToken ct)
    {
        var existing = await _repo.GetByIdAsync(command.Id, ct) ?? throw new NotFoundException("User not found");

        existing.TimeZone = command.Update.TimeZone;
        await _repo.UpdateAsync(existing, ct);

        return command.Update;
    }
}
