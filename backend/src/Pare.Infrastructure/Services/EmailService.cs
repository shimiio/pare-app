using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Resend;
using Pare.Application.Emails;
using Pare.Application.Interfaces;

namespace Pare.Infrastructure.Services;

// Sends through Resend in production. What the emails say lives in EmailTemplates.
public sealed class EmailService(IConfiguration config, ILogger<EmailService> logger) : IEmailService
{
    public async Task SendReminderAsync(string toEmail, string toName, IEnumerable<Domain.Entities.Subscription> subscriptions, string unsubscribeToken)
    {
        var appUrl = config["App:BaseUrl"] ?? "http://localhost:5000";
        var content = EmailTemplates.Reminder(
            toName,
            toEmail,
            [.. subscriptions],
            today: DateOnly.FromDateTime(DateTime.UtcNow),
            appUrl,
            unsubscribeUrl: $"{appUrl}/unsubscribe?token={Uri.EscapeDataString(unsubscribeToken)}");

        await SendAsync(toEmail, content);
        logger.LogInformation("Reminder sent to {Email}", toEmail);
    }

    public async Task SendVerificationCodeAsync(string toEmail, string toName, string code)
    {
        await SendAsync(toEmail, EmailTemplates.VerificationCode(toName, code));
        logger.LogInformation("Verification code sent to {Email}", toEmail);
    }

    private async Task SendAsync(string toEmail, EmailContent content)
    {
        var apiKey = config["Resend:ApiKey"]
            ?? throw new InvalidOperationException("Resend:ApiKey not configured");
        var emailSender = config["Resend:EmailSender"]
            ?? throw new InvalidOperationException("Resend:EmailSender not configured");

        var client = ResendClient.Create(apiKey);
        await client.EmailSendAsync(new EmailMessage
        {
            From = $"pare <{emailSender}>",
            To = { toEmail },
            Subject = content.Subject,
            HtmlBody = content.Html,
            TextBody = content.Text,
        });
    }
}
