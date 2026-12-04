using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Pare.Domain.Enums;
using Pare.Infrastructure.Data;

namespace Pare.Infrastructure.Jobs;

// Runs every hour. A payment day ends at midnight in the user's own time zone, which is a
// different UTC hour for everyone, so each run moves on the payments whose day is over
// where their user lives. Moving a date twice is impossible (it is no longer in the past),
// so running hourly, or again after a failure, is safe.
public sealed class RenewalJob(AppDbContext db, TimeProvider time, ILogger<RenewalJob> logger)
{
    public async Task ExecuteAsync(CancellationToken ct)
    {
        var utcNow = time.GetUtcNow();
        var utcToday = DateOnly.FromDateTime(utcNow.UtcDateTime);

        // No one's date is more than a day ahead of UTC (UTC+14 at most), so a payment whose
        // day is over anywhere is at most today in UTC. The rest is decided per user below.
        var candidates = await db.Subscriptions
            .Include(s => s.User)
            .Where(s => s.Status == Status.Active && s.NextBillingDate <= utcToday)
            .ToListAsync(ct);

        var renewed = 0;
        foreach (var subscription in candidates)
        {
            var userToday = DateOnly.FromDateTime(subscription.User.LocalNow(utcNow));
            if (!subscription.RenewIfPast(userToday)) continue;

            renewed++;
            logger.LogInformation(
                "RenewalJob: renewed subscription {Id} for user {UserId}, next billing {Date}",
                subscription.Id, subscription.UserId, subscription.NextBillingDate);
        }

        if (renewed > 0) await db.SaveChangesAsync(ct);
        logger.LogInformation("RenewalJob: renewed {Count} subscriptions", renewed);
    }
}
