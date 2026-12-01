using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Pare.Domain.Enums;
using Pare.Infrastructure.Data;

namespace Pare.Infrastructure.Jobs;

public sealed class RenewalJob(AppDbContext db, ILogger<RenewalJob> logger)
{
    public async Task ExecuteAsync(CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var subscriptions = await db.Subscriptions
            .Where(s => s.Status == Status.Active && s.NextBillingDate <= today)
            .ToListAsync(ct);

        if (subscriptions.Count == 0)
        {
            logger.LogInformation("RenewalJob: no subscriptions to renew");
            return;
        }

        foreach (var subscription in subscriptions)
        {
            // The first payment after today, so a subscription the job missed for a few
            // cycles (server down) catches up at once instead of one cycle per run
            subscription.NextBillingDate = subscription.CalculateNextBillingDate(after: today);

            logger.LogInformation(
                "RenewalJob: renewed subscription {Id} for user {UserId}, next billing {Date}",
                subscription.Id, subscription.UserId, subscription.NextBillingDate);
        }

        await db.SaveChangesAsync(ct);
    }
}
