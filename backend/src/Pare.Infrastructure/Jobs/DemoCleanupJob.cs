using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Pare.Infrastructure.Data;

namespace Pare.Infrastructure.Jobs;

// Deletes demo accounts whose 24 hours are up. Their subscriptions and sessions go with them:
// every table that points at users deletes on cascade.
public sealed class DemoCleanupJob(AppDbContext db, ILogger<DemoCleanupJob> logger)
{
    public async Task ExecuteAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;

        var count = await db.Users
            .Where(u => u.DemoExpiresAtUtc <= now)
            .ExecuteDeleteAsync(ct);

        logger.LogInformation("DemoCleanupJob: deleted {Count} expired demo accounts", count);
    }
}
