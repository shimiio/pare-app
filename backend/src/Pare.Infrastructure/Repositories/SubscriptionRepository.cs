using Microsoft.EntityFrameworkCore;
using Pare.Domain.Entities;
using Pare.Application.Interfaces;
using Pare.Infrastructure.Data;

namespace Pare.Infrastructure.Repositories;

public sealed class SubscriptionRepository(AppDbContext db) : ISubscriptionRepository
{
    private readonly AppDbContext _db = db;

    // GET all
    public async Task<IEnumerable<Subscription>> GetAllAsync(int userId, CancellationToken ct)
    {
        return await _db.Subscriptions
            .AsNoTracking()
            .Where(s => s.UserId == userId)
            .ToListAsync(ct);
    }

    // GET by id
    public async Task<Subscription?> GetByIdAsync(int id, int userId, CancellationToken ct)
    {
        return await _db.Subscriptions
            .AsNoTracking()
            .Where(s => s.Id == id && s.UserId == userId)
            .FirstOrDefaultAsync(ct);
    }

    // POST
    public async Task<Subscription> CreateAsync(Subscription subscription, CancellationToken ct)
    {
        _db.Subscriptions.Add(subscription);
        await _db.SaveChangesAsync(ct);

        return subscription;
    }

    // PUT
    public async Task<Subscription?> UpdateAsync(int id, int userId, Subscription subscription, CancellationToken ct)
    {
        var updated = await _db.Subscriptions
            .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId, ct);

        if (updated is null) return null;

        updated.Name = subscription.Name;
        updated.Price = subscription.Price;
        updated.Currency = subscription.Currency;
        updated.BillingCycle = subscription.BillingCycle;
        updated.Status = subscription.Status;
        updated.NextBillingDate = subscription.NextBillingDate;
        updated.StartDate = subscription.StartDate;
        updated.ServiceUrl = subscription.ServiceUrl;
        updated.TrialEndsOn = subscription.TrialEndsOn;
        updated.EndsOn = subscription.EndsOn;
        updated.DateFlexDays = subscription.DateFlexDays;

        await _db.SaveChangesAsync(ct);
        return updated;
    }

    // DELETE
    public async Task<bool> DeleteByIdAsync(int id, int userId, CancellationToken ct)
    {
        int rowsDeleted = await _db.Subscriptions
            .Where(s => s.Id == id && s.UserId == userId)
            .ExecuteDeleteAsync(ct);

        return rowsDeleted > 0;
    }

    public async Task<List<Subscription>> GetReminderCandidatesAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        return await _db.Subscriptions
            .AsNoTracking()
            .Include(s => s.User)
            .Where(s => s.Status == Domain.Enums.Status.Active
                    && s.NextBillingDate >= from
                    && s.NextBillingDate <= to
                    && (s.LastReminderForDate == null || s.LastReminderForDate != s.NextBillingDate)
                    && s.User.IsEmailVerified)
            .ToListAsync(ct);
    }

    public async Task MarkRemindedAsync(IEnumerable<int> ids, CancellationToken ct)
    {
        var idList = ids.ToList();

        // One UPDATE, and it copies the date inside the database: the reminder is recorded
        // for the payment date the row has, even if the user edited it a moment ago
        await _db.Subscriptions
            .Where(s => idList.Contains(s.Id))
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.LastReminderForDate, x => x.NextBillingDate), ct);
    }

    public async Task<int> CountByUserIdAsync(int userId, CancellationToken ct)
    {
        return await _db.Subscriptions
            .CountAsync(s => s.UserId == userId, ct);
    }
}
