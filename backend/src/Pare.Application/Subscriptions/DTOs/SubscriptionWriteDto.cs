using Pare.Domain.Enums;

namespace Pare.Application.Subscriptions.DTOs;

public sealed class SubscriptionWriteDto
{
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Currency { get; set; } = string.Empty;
    public BillingCycle BillingCycle { get; set; }
    public Status Status { get; set; }
    public DateOnly NextBillingDate { get; set; }
    public DateOnly StartDate { get; set; }
    public string ServiceUrl { get; set; } = string.Empty;
    // Free until this day, which is the first payment (null: no trial)
    public DateOnly? TrialEndsOn { get; set; }
    // No payment after this day (null: no end)
    public DateOnly? EndsOn { get; set; }
    // The charge can land this many days either side of the date (0: exact)
    public int DateFlexDays { get; set; }
}
