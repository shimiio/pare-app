using MediatR;
using Pare.Application.User.DTOs;

namespace Pare.Application.User.Commands.StartDemo;

public sealed record StartDemoCommand : IRequest<AuthResponseDto>;
