using MediatR;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Commands.UpdateUserTimeZone;

public sealed record UpdateUserTimeZoneCommand(int Id, UpdateTimeZoneDto Update) : IRequest<UpdateTimeZoneDto>;
