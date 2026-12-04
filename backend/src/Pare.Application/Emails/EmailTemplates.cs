using System.Globalization;
using System.Net;
using Pare.Domain.Entities;
using Pare.Domain.Enums;
using static Pare.Application.Emails.EmailLayout;

namespace Pare.Application.Emails;

public sealed record EmailContent(string Subject, string Html, string Text);

// What each email says, apart from how it is sent: the Resend service (production) and the
// SMTP one (local) both send exactly this, so the two can't drift apart.
public static class EmailTemplates
{
    // English names whatever the server's culture is
    private static readonly CultureInfo English = CultureInfo.InvariantCulture;

    // Amounts the way the app shows them ("10,99 €", "1.205,76 €", "100 $"). Separators are
    // spelled out instead of taken from the de-DE culture, which a container built with
    // invariant globalization does not have.
    private static readonly NumberFormatInfo Numbers = new()
    {
        NumberDecimalSeparator = ",",
        NumberGroupSeparator = ".",
    };

    private static readonly Dictionary<string, string> Symbols = new()
    {
        ["EUR"] = "€", ["USD"] = "$", ["GBP"] = "£", ["UAH"] = "₴",
        ["CZK"] = "Kč", ["PLN"] = "zł", ["JPY"] = "¥",
    };

    public static string Money(decimal amount, string currency)
    {
        var number = amount.ToString(amount % 1 == 0 ? "#,0" : "#,0.00", Numbers);
        return $"{number} {Symbols.GetValueOrDefault(currency, currency)}";
    }

    private static string CycleName(BillingCycle cycle) => cycle switch
    {
        BillingCycle.Monthly => "Monthly",
        BillingCycle.Yearly => "Yearly",
        BillingCycle.Weekly => "Weekly",
        BillingCycle.EveryTwentyEightDays => "Every 28 days",
        _ => "",
    };

    // Names come from users: encode them, or a subscription called "<b>" would be markup
    private static string E(string text) => WebUtility.HtmlEncode(text);

    public static EmailContent Reminder(
        string toName,
        string toEmail,
        IReadOnlyList<Subscription> subscriptions,
        DateOnly today,
        string appUrl,
        string unsubscribeUrl)
    {
        // An approximate date can come a few days early: count from the earliest it can be
        subscriptions = [.. subscriptions.OrderBy(s => s.NextBillingDate)];
        var date = subscriptions[0].NextBillingDate;
        var earliest = subscriptions.Min(s => s.NextBillingDate.AddDays(-s.DateFlexDays));
        var days = earliest.DayNumber - today.DayNumber;
        var when = days switch { <= 0 => "Today", 1 => "Tomorrow", _ => $"In {days} days" };
        var dateLong = date.ToString("dddd, d MMMM", English);
        var dateShort = date.ToString("d MMM", English);

        var single = subscriptions.Count == 1;
        var what = single ? subscriptions[0].Name : $"{subscriptions.Count} subscriptions";
        var verb = single ? "renews" : "renew";

        // "on 15 Dec", or "around 15 Dec" when the day moves on the service's side
        var approximate = subscriptions.Any(s => s.DateFlexDays > 0);
        var oneDay = subscriptions.All(s => s.NextBillingDate == date);
        var on = approximate ? "around" : "on";
        static string WhenShort(Subscription s) =>
            (s.DateFlexDays > 0 ? "around " : "on ") + s.NextBillingDate.ToString("d MMM", English);

        // The payment that ends a free trial is the first one: the moment to cancel if it was
        // only a try. A single trial gets its own headline; in a list, its line says so.
        static bool EndsTrial(Subscription s) => s.TrialEndsOn == s.NextBillingDate;
        if (single && EndsTrial(subscriptions[0]))
        {
            what = $"The free trial of {subscriptions[0].Name}";
            verb = "ends";
        }
        // Several payments on different days: the headline gives no date, each line has its own
        var datePerLine = !single && !oneDay;
        string Detail(Subscription s)
        {
            var detail = EndsTrial(s) ? $"{CycleName(s.BillingCycle)}, first payment after the free trial" : CycleName(s.BillingCycle);
            if (s.DateFlexDays > 0) detail += $", give or take {s.DateFlexDays} {(s.DateFlexDays == 1 ? "day" : "days")}";
            return datePerLine ? $"{detail}, {WhenShort(s)}" : detail;
        }
        var headlineDate = datePerLine ? "soon" : $"{on} {dateLong}";
        var subjectDate = datePerLine ? "soon" : $"{on} {dateShort}";

        // A total only means something when everything is in one currency
        var currencies = subscriptions.Select(s => s.Currency).Distinct().ToList();
        var total = currencies.Count == 1 ? Money(subscriptions.Sum(s => s.Price), currencies[0]) : null;

        var subject = total is null
            ? $"{what} {verb} {subjectDate}"
            : $"{what} {verb} {subjectDate}: {total}";

        var rows = string.Concat(subscriptions.Select(s => $"""
            <tr>
                <td style="padding:12px 0;border-top:1px solid {Raised};">
                    <div style="font-size:15px;font-weight:600;color:{Fg};">{E(s.Name)}</div>
                    <div style="padding-top:2px;font-size:13px;color:{Fg4};">{E(Detail(s))}</div>
                </td>
                <td align="right" style="padding:12px 0;border-top:1px solid {Raised};font-size:15px;font-weight:600;color:{Fg};white-space:nowrap;">
                    {Money(s.Price, s.Currency)}
                </td>
            </tr>
            """));

        var totalRow = total is null || single ? "" : $"""
            <tr>
                <td style="padding:12px 0 0 0;border-top:1px solid {Raised};font-size:13px;color:{Fg3};">Total</td>
                <td align="right" style="padding:12px 0 0 0;border-top:1px solid {Raised};font-size:15px;font-weight:700;color:{Pear};white-space:nowrap;">{total}</td>
            </tr>
            """;

        var body = $"""
            <span style="display:inline-block;padding:4px 10px;border-radius:8px;background-color:#2e2516;font-size:12px;font-weight:600;color:{Amber};">{when}</span>
            <h1 style="margin:14px 0 6px 0;font-size:22px;line-height:1.3;font-weight:700;color:{Fg};">{E(what)} {verb} {headlineDate}</h1>
            <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:{Fg3};">Hi {E(toName)}, a heads-up before the money goes.</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                {rows}
                {totalRow}
            </table>
            <p style="margin:24px 0 20px 0;font-size:14px;line-height:1.6;color:{Fg3};">
                Not using {(single ? "it" : "one of them")} any more? Cancel with the service before then, and mark it Cancelled in pare.
            </p>
            {Button($"{appUrl}/subscriptions", "Open pare")}
            """;

        var footer = $"""
            You get this because reminders are on for {E(toEmail)}.<br>
            <a href="{unsubscribeUrl}" style="color:{Fg4};text-decoration:underline;">Turn reminders off</a>
            """;

        var preheader = datePerLine
            ? (total is null ? $"{when}: {what}." : $"{total} in the coming days.")
            : (total is null ? $"{when}, {dateLong}." : $"{total} {on} {dateLong}.");

        var text = $"""
            {when}: {what} {verb} {headlineDate}

            Hi {toName}, a heads-up before the money goes.

            {string.Join("\n", subscriptions.Select(s => $"- {s.Name} ({Detail(s)}): {Money(s.Price, s.Currency)}"))}
            {(total is null || single ? "" : $"\nTotal: {total}\n")}
            Not using {(single ? "it" : "one of them")} any more? Cancel with the service before then, and mark it Cancelled in pare.

            Open pare: {appUrl}/subscriptions

            You get this because reminders are on for {toEmail}.
            Turn reminders off: {unsubscribeUrl}
            """;

        return new EmailContent(subject, Wrap(E(preheader), body, footer), text);
    }

    public static EmailContent VerificationCode(string toName, string code)
    {
        var body = $"""
            <h1 style="margin:0 0 6px 0;font-size:22px;line-height:1.3;font-weight:700;color:{Fg};">Your code</h1>
            <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:{Fg3};">Hi {E(toName)}, type this in Settings to verify your email and turn reminders on.</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                    <td align="center" style="padding:18px;border-radius:12px;background-color:{Canvas};font-family:{Mono};font-size:34px;font-weight:700;letter-spacing:0.3em;text-indent:0.3em;color:{Pear};">{E(code)}</td>
                </tr>
            </table>
            <p style="margin:24px 0 0 0;font-size:13px;line-height:1.6;color:{Fg4};">It works for 10 minutes. If you didn't ask for it, you can ignore this email.</p>
            """;

        var text = $"""
            Your code: {code}

            Hi {toName}, type this in Settings to verify your email and turn reminders on.

            It works for 10 minutes. If you didn't ask for it, you can ignore this email.
            """;

        return new EmailContent(
            $"{code} is your pare code",
            Wrap($"{code} is your code. It works for 10 minutes.", body, "pare · subscriptions, pared down"),
            text);
    }
}
