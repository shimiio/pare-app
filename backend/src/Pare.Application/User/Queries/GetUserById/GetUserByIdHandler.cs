using MediatR;
using Pare.Application.Exceptions;
using Pare.Application.Interfaces;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Queries.GetUserById;

public sealed class GetUserByIdHandler(IUserRepository repo)
        : IRequestHandler<GetUserByIdQuery, UserDto>
{
    private readonly IUserRepository _repo = repo;

    public async Task<UserDto> Handle(
        GetUserByIdQuery query,
        CancellationToken ct)
    {
        var user = await _repo.GetByIdAsync(query.Id, ct) ?? throw new NotFoundException("User not found");
        return new UserDto
        {
            Name = user.Name,
            Email = user.Email,
            Currency = user.Currency,
            IsEmailVerified = user.IsEmailVerified,
            IsDemo = user.IsDemo,
            DemoExpiresAtUtc = user.DemoExpiresAtUtc,
            TimeZone = user.TimeZone,
            ReminderDaysBefore = user.ReminderDaysBefore,
            ReminderHour = user.ReminderHour
        };
    }
}
