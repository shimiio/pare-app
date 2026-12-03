using MediatR;
using Pare.Application.Common;
using Pare.Application.Exceptions;
using Pare.Application.Interfaces;
using Pare.Application.User.DTOs;
using Pare.Domain.Entities;

namespace Pare.Application.User.Commands.StartDemo;

// A visitor tries the app without signing up: a fresh account of their own, with sample
// subscriptions, signed in at once. Nobody else sees it, and DemoCleanupJob deletes it later.
public sealed class StartDemoHandler(IUserRepository repo, IJwtTokenService jwtService)
        : IRequestHandler<StartDemoCommand, AuthResponseDto>
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(24);

    // Each demo is a few rows in the database, created without signing up. The per-IP rate limit
    // slows one visitor; this ceiling caps them all, so a flood from many addresses cannot fill the disk.
    public const int MaxLiveDemos = 500;

    public async Task<AuthResponseDto> Handle(StartDemoCommand command, CancellationToken ct)
    {
        if (await repo.CountLiveDemosAsync(ct) >= MaxLiveDemos)
            throw new TooManyRequestsException("The demo is busy right now, please try again later");

        var now = DateTime.UtcNow;
        var expiresAt = now + Lifetime;
        var plainToken = RefreshTokenGenerator.NewPlainToken();

        // The user, its subscriptions and its session are saved together
        var user = new Domain.Entities.User
        {
            Name = "Demo",
            // Unique, and unreachable: .invalid is reserved and never resolves, so no mail can
            // go there. It stays unverified, which also keeps it out of the reminder emails.
            Email = $"demo-{Guid.NewGuid():N}@demo.invalid",
            // No password: an empty hash can never match, and LoginUserHandler refuses demo accounts
            PasswordHash = string.Empty,
            Currency = "EUR",
            DemoExpiresAtUtc = expiresAt,
            Subscriptions = DemoSeed.Create(DateOnly.FromDateTime(now)),
            RefreshTokens =
            [
                new RefreshToken
                {
                    TokenHash = TokenHasher.Hash(plainToken),
                    // The session ends with the account
                    ExpiresAtUtc = expiresAt,
                    CreatedAtUtc = now
                }
            ]
        };

        await repo.CreateAsync(user, ct);

        return new AuthResponseDto
        {
            JwtToken = jwtService.GenerateToken(user.Id, user.Email),
            RefreshToken = plainToken
        };
    }
}
