using Microsoft.Extensions.Logging;
using Pare.Application.Interfaces;
using Pare.Domain.Entities;

namespace Pare.Application.Services;

// Runs every hour. Each user gets their reminder on their own clock: so many days before a
// payment (ReminderDaysBefore), from the hour they chose (ReminderHour) in their time zone.
public sealed class ReminderService(
    IEmailService emailService,
    ISubscriptionRepository subscriptionRepository,
    IUnsubscribeTokenRepository unsubscribeRepo,
    TimeProvider time,
    ILogger<ReminderService> logger) : IReminderService
{
    // The most days before a payment a user can ask for (the settings validator uses it too)
    public const int MaxDaysBefore = 14;

    // The widest "± days" window a subscription date can have (the subscription validator uses it)
    public const int MaxDateFlexDays = 7;

    public async Task ExecuteAsync(CancellationToken ct)
    {
        var utcNow = time.GetUtcNow();
        var utcToday = DateOnly.FromDateTime(utcNow.UtcDateTime);

        // Every user's date is within a day of the UTC date, so any reminder due right now,
        // anywhere, is for a payment in this range. IsDue picks the ones due for each user.
        var candidates = await subscriptionRepository.GetReminderCandidatesAsync(
            from: utcToday.AddDays(-1), to: utcToday.AddDays(MaxDaysBefore + MaxDateFlexDays + 1), ct);

        var dueByUser = candidates
            .Where(s => IsDue(s, utcNow))
            .GroupBy(s => s.UserId)
            .ToList();

        if (dueByUser.Count == 0)
        {
            logger.LogInformation("ReminderService: no reminders due this hour");
            return;
        }

        foreach (var group in dueByUser)
        {
            var user = group.First().User;
            var subscriptions = group.ToList();
            var unsubscribeToken = await unsubscribeRepo.GetByUserIdAsync(user.Id, ct);

            await emailService.SendReminderAsync(
                toEmail: user.Email,
                toName: user.Name,
                subscriptions: subscriptions,
                unsubscribeToken: unsubscribeToken?.Token ?? string.Empty,
                today: DateOnly.FromDateTime(user.LocalNow(utcNow)));

            // Marked straight after this user's email, not after the whole loop: if the email to
            // the next user fails and Hangfire retries the job, this user is not emailed twice
            await subscriptionRepository.MarkRemindedAsync(subscriptions.Select(s => s.Id), ct);
        }

        logger.LogInformation("ReminderService: sent {Count} reminder emails for {SubCount} subscriptions",
            dueByUser.Count,
            dueByUser.Sum(g => g.Count()));
    }

    // Due when, on the user's own clock, it is the reminder day and the reminder hour has come,
    // and this payment has not had its reminder yet. "Has come" rather than "is exactly": if
    // the server was down at that hour, the next run that day still sends it.
    public static bool IsDue(Subscription subscription, DateTimeOffset utcNow)
    {
        var user = subscription.User;
        var local = user.LocalNow(utcNow);

        // A payment of 0 takes no money, so there is nothing to warn about
        return subscription.Price > 0
            && subscription.LastReminderForDate != subscription.NextBillingDate
            // An approximate date is warned about before the earliest day it can come
            && subscription.NextBillingDate.AddDays(-user.ReminderDaysBefore - subscription.DateFlexDays) == DateOnly.FromDateTime(local)
            && local.Hour >= user.ReminderHour;
    }
}
