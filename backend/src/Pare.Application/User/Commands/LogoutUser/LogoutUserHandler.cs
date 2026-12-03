using MediatR;
using Pare.Application.Common;
using Pare.Application.Interfaces;

namespace Pare.Application.User.Commands.LogoutUser;

public sealed class LogoutUserHandler(IRefreshTokenRepository refreshTokens, IUserRepository users)
        : IRequestHandler<LogoutUserCommand, Unit>
{
    private readonly IRefreshTokenRepository _refreshTokens = refreshTokens;
    private readonly IUserRepository _users = users;

    public async Task<Unit> Handle(LogoutUserCommand command, CancellationToken ct)
    {
        var tokenHash = TokenHasher.Hash(command.RefreshToken.RefreshToken);

        // Leaving a demo ends it: nobody can sign back into a demo account, so it is deleted
        // now (its session goes with it) instead of waiting for DemoCleanupJob
        var session = await _refreshTokens.GetByHashAsync(tokenHash, ct);
        if (session?.User.IsDemo == true)
        {
            await _users.DeleteByIdAsync(session.UserId, ct);
            return Unit.Value;
        }

        // End only this browser's session. An unknown token (already expired, or revoked by a
        // password change elsewhere) is not an error: the result is the same, the user is logged out.
        await _refreshTokens.DeleteByHashAsync(tokenHash, ct);

        return Unit.Value;
    }
}
