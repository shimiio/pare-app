using Pare.Domain.Entities;

namespace Pare.Application.Interfaces;

public interface IEmailService
{
    // today: the user's own date, which "Tomorrow" and "In 3 days" are counted from
    Task SendReminderAsync(string toEmail, string toName, IEnumerable<Subscription> subscriptions, string unsubscribeToken, DateOnly today);
    Task SendVerificationCodeAsync(string toEmail, string toName, string code);
}
