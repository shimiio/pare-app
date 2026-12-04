using Pare.Domain.Entities;

namespace Pare.Application.Interfaces;

public interface ISubscriptionRepository
{
    // GET all
    Task<IEnumerable<Subscription>> GetAllAsync(int userId, CancellationToken ct);
    // GET by id
    Task<Subscription?> GetByIdAsync(int id, int userId, CancellationToken ct);
    // POST
    Task<Subscription> CreateAsync(Subscription subscription, CancellationToken ct);
    // PUT
    Task<Subscription?> UpdateAsync(int id, int userId, Subscription subscription, CancellationToken ct);
    // DELETE
    Task<bool> DeleteByIdAsync(int id, int userId, CancellationToken ct);
    // Active subscriptions of verified users, paying between from and to, whose reminder for
    // that payment has not gone out yet; with their user, whose settings decide the rest
    Task<List<Subscription>> GetReminderCandidatesAsync(DateOnly from, DateOnly to, CancellationToken ct);
    // Records that these subscriptions got the reminder for their current payment date
    Task MarkRemindedAsync(IEnumerable<int> ids, CancellationToken ct);
    // Get subscriptions count by user Id
    Task<int> CountByUserIdAsync(int userId, CancellationToken ct);
}
