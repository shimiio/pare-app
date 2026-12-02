using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Pare.Application.Emails;
using Pare.Application.Interfaces;

namespace Pare.Infrastructure.Services;

// Sends to a local SMTP catcher in development, with the same emails as production
// (EmailTemplates), so what you see locally is what users get.
public sealed class SmtpEmailService(IConfiguration config, ILogger<SmtpEmailService> logger) : IEmailService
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

        await SendAsync(toEmail, toName, content);
        logger.LogInformation("Reminder sent to {Email}", toEmail);
    }

    public async Task SendVerificationCodeAsync(string toEmail, string toName, string code)
    {
        await SendAsync(toEmail, toName, EmailTemplates.VerificationCode(toName, code));
        logger.LogInformation("Verification code sent to {Email}", toEmail);
    }

    private async Task SendAsync(string toEmail, string toName, EmailContent content)
    {
        var host = config["Email:Host"] ?? "localhost";
        var port = int.Parse(config["Email:Port"] ?? "1025");

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = false,
            Credentials = CredentialCache.DefaultNetworkCredentials
        };

        // Plain text first and HTML as the alternative, as mail apps expect
        using var message = new MailMessage
        {
            From = new MailAddress("noreply@pare.dev", "pare"),
            Subject = content.Subject,
            Body = content.Text,
        };
        message.AlternateViews.Add(
            AlternateView.CreateAlternateViewFromString(content.Html, null, MediaTypeNames.Text.Html));
        message.To.Add(new MailAddress(toEmail, toName));

        await client.SendMailAsync(message);
    }
}
