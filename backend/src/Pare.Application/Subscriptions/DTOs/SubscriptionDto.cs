using Pare.Domain.Enums;
using Pare.Domain.Entities;

namespace Pare.Application.Subscriptions.DTOs;

public sealed class SubscriptionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Currency { get; set; } = string.Empty;
    public BillingCycle BillingCycle { get; set; }
    public Status Status { get; set; }
    public DateOnly NextBillingDate { get; set; }
    public DateOnly StartDate { get; set; }
    public string ServiceUrl { get; set; } = string.Empty;
    public DateOnly? TrialEndsOn { get; set; }
    public DateOnly? EndsOn { get; set; }
    public int DateFlexDays { get; set; }

    public static SubscriptionDto FromEntity(Subscription s) => new()
    {
        Id = s.Id,
        Name = s.Name,
        Price = s.Price,
        Currency = s.Currency,
        BillingCycle = s.BillingCycle,
        Status = s.Status,
        NextBillingDate = s.NextBillingDate,
        StartDate = s.StartDate,
        ServiceUrl = s.ServiceUrl,
        TrialEndsOn = s.TrialEndsOn,
        EndsOn = s.EndsOn,
        DateFlexDays = s.DateFlexDays
    };
}
