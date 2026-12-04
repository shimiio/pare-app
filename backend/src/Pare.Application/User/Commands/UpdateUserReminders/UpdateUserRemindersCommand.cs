using MediatR;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Commands.UpdateUserReminders;

public sealed record UpdateUserRemindersCommand(int Id, UpdateRemindersDto Update) : IRequest<UpdateRemindersDto>;
