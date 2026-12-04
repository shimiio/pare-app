using Pare.Domain.Enums;

namespace Pare.Domain.Entities;

public sealed class Subscription
{
    // The first payment after `after` (the current payment date when left out), counted
    // from the start date. Counting every payment from the start keeps its day of the month:
    // a subscription from 31 January pays on 28 February and on 31 March again. Adding a
    // month to the previous payment would leave it on the 28th for good after February.
    // The frontend counts the same way (calculateNextBilling), so both agree on the date.
    public DateOnly CalculateNextBillingDate(DateOnly? after = null)
    {
        var from = after ?? NextBillingDate;
        var anchor = StartDate == default ? NextBillingDate : StartDate;

        for (var k = 0; ; k++)
        {
            var payment = PaymentAt(anchor, k);
            if (payment is null) return NextBillingDate; // unknown cycle: leave the date alone
            if (payment > from) return payment.Value;
        }
    }

    // Moves a payment whose day is over on to the next one. The payment day itself counts as
    // "today" until the user's day ends, so a payment is never moved on the day it is due.
    // Returns whether anything changed.
    public bool RenewIfPast(DateOnly today)
    {
        if (NextBillingDate >= today) return false;

        // The first payment from today on: a subscription the job missed for a few cycles
        // (server down) catches up at once instead of one cycle per run
        NextBillingDate = CalculateNextBillingDate(after: today.AddDays(-1));
        return true;
    }

    // The k-th payment from the anchor; k = 0 is the anchor itself
    private DateOnly? PaymentAt(DateOnly anchor, int k) => BillingCycle switch
    {
        BillingCycle.Monthly => anchor.AddMonths(k),
        BillingCycle.Yearly => anchor.AddYears(k),
        BillingCycle.Weekly => anchor.AddDays(7 * k),
        BillingCycle.EveryTwentyEightDays => anchor.AddDays(28 * k),
        _ => null
    };

    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Currency { get; set; } = string.Empty;
    public BillingCycle BillingCycle { get; set; }
    public Status Status { get; set; }
    public DateOnly NextBillingDate { get; set; }
    public DateOnly StartDate { get; set; }
    public string ServiceUrl { get; set; } = string.Empty;

    // The payment date the last reminder email was about. A reminder goes out once per payment:
    // a job run that retries, or a second run in the same hour, sees it and sends nothing again.
    // A new payment date (renewed or edited) no longer matches, so its reminder can go out.
    public DateOnly? LastReminderForDate { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;
}
