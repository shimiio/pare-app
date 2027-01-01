using FluentAssertions;
using Pare.Application.Emails;
using Pare.Domain.Entities;
using Pare.Domain.Enums;

namespace Pare.UnitTests.Services;

public sealed class EmailTemplatesTests
{
    private static readonly DateOnly Today = new(2026, 12, 2);

    private static Subscription Sub(string name, decimal price, string currency = "EUR") => new()
    {
        Name = name,
        Price = price,
        Currency = currency,
        BillingCycle = BillingCycle.Monthly,
        NextBillingDate = Today.AddDays(3),
    };

    private static EmailContent Reminder(params Subscription[] subs) =>
        EmailTemplates.Reminder("Pavlo", "p@example.test", subs, Today, "https://app.test", "https://app.test/unsubscribe?token=t");

    [Theory]
    [InlineData(10.99, "EUR", "10,99 €")]
    [InlineData(4.5, "EUR", "4,50 €")]
    [InlineData(100, "USD", "100 $")]
    [InlineData(1205.76, "EUR", "1.205,76 €")]
    [InlineData(5, "XYZ", "5 XYZ")]
    public void Money_ShouldMatchTheWebAppFormat(decimal amount, string currency, string expected)
    {
        EmailTemplates.Money(amount, currency).Should().Be(expected);
    }

    [Fact]
    public void Reminder_ForOneSubscription_ShouldNameItInTheSubject()
    {
        var email = Reminder(Sub("Spotify", 10.99m));

        email.Subject.Should().Be("Spotify renews on 5 Dec: 10,99 €");
        email.Html.Should().Contain("In 3 days").And.Contain("Saturday, 5 December");
        email.Text.Should().Contain("- Spotify (Monthly): 10,99 €");
    }

    [Fact]
    public void Reminder_ForSeveralInOneCurrency_ShouldShowTheTotal()
    {
        var email = Reminder(Sub("Spotify", 10.99m), Sub("Netflix", 13.99m));

        email.Subject.Should().Be("2 subscriptions renew on 5 Dec: 24,98 €");
        email.Html.Should().Contain("Total");
    }

    [Fact]
    public void Reminder_ForMixedCurrencies_ShouldNotAddThemUp()
    {
        var email = Reminder(Sub("Spotify", 10.99m), Sub("GitHub", 10m, "USD"));

        email.Subject.Should().Be("2 subscriptions renew on 5 Dec");
        email.Html.Should().NotContain("Total");
    }

    [Fact]
    public void Reminder_ShouldEncodeNamesUsersTyped()
    {
        var email = EmailTemplates.Reminder(
            "<i>Pavlo</i>", "p@example.test", [Sub("<b>Evil</b>", 1m)], Today, "https://app.test", "https://app.test/u");

        email.Html.Should().NotContain("<b>Evil</b>").And.Contain("&lt;b&gt;Evil&lt;/b&gt;");
        email.Html.Should().NotContain("<i>Pavlo</i>");
    }

    [Fact]
    public void Pear_ShouldPaintPixelsWithGradients_SoDarkModeKeepsTheirColors()
    {
        var email = EmailTemplates.VerificationCode("Pavlo", "123456");

        email.Html.Should().Contain($"background-image:linear-gradient({EmailLayout.Peel},{EmailLayout.Peel})");
    }

    [Fact]
    public void VerificationCode_ShouldPutTheCodeInSubjectAndBody()
    {
        var email = EmailTemplates.VerificationCode("Pavlo", "123456");

        email.Subject.Should().Be("123456 is your pare code");
        email.Html.Should().Contain("123456");
        email.Text.Should().Contain("Your code: 123456");
    }

    [Fact]
    public void Reminder_ForTheEndOfAFreeTrial_SaysTheTrialEnds()
    {
        var sub = Sub("Discord Nitro", 9.99m);
        sub.TrialEndsOn = sub.NextBillingDate;

        var email = Reminder(sub);

        email.Subject.Should().Be("The free trial of Discord Nitro ends on 5 Dec: 9,99 €");
        email.Text.Should().Contain("first payment after the free trial");
    }

    [Fact]
    public void Reminder_AfterTheTrial_IsAnOrdinaryRenewal()
    {
        var sub = Sub("Discord Nitro", 9.99m);
        sub.TrialEndsOn = sub.NextBillingDate.AddMonths(-1);

        Reminder(sub).Subject.Should().Be("Discord Nitro renews on 5 Dec: 9,99 €");
    }
}
