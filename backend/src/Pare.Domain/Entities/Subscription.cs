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
        var anchor = FirstPaymentDate;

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
        // An approximate date waits until its whole window has passed: the charge may still
        // come a few days late, and until then it is the payment the user is waiting for
        if (NextBillingDate.AddDays(DateFlexDays) >= today) return false;

        // The first payment whose window is not over: a subscription the job missed for a few
        // cycles (server down) catches up at once instead of one cycle per run
        var next = CalculateNextBillingDate(after: today.AddDays(-1 - DateFlexDays));

        // Past its end there is no next payment: it stops, and the date stays on its last one
        if (EndsOn is not null && next > EndsOn)
        {
            Status = Status.Cancelled;
            return true;
        }

        NextBillingDate = next;
        return true;
    }

    // The day payments are counted from: the end of a free trial (the first paid day), or the
    // start date. Without a start date (rows from before it existed), the next payment.
    public DateOnly FirstPaymentDate =>
        TrialEndsOn ?? (StartDate == default ? NextBillingDate : StartDate);

    // Still in the free trial: nothing has been paid yet
    public bool IsInTrial(DateOnly today) => TrialEndsOn is not null && today < TrialEndsOn;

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

    // A free trial: nothing is paid before this day, and the first payment is on it
    // (StartDate is when the trial began). Null for a subscription paid from the start.
    public DateOnly? TrialEndsOn { get; set; }

    // The last day it can charge: a one-off, a fixed number of payments, a gift that runs out.
    // No payment after it; the renewal job marks it Cancelled once it is over. Null: no end.
    public DateOnly? EndsOn { get; set; }

    // How many days either side of NextBillingDate the charge really lands, for services whose
    // day moves on their side (bank processing, charges that wait for a balance). 0: exact.
    // The reminder comes that many days earlier, and the date moves on after the window.
    public int DateFlexDays { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;
}
