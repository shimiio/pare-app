using FluentAssertions;
using Microsoft.Extensions.Logging;
using Moq;
using Pare.Application.Interfaces;
using Pare.Application.Services;
using Pare.Domain.Entities;
using Pare.UnitTests.TestDoubles;
using UserEntity = Pare.Domain.Entities.User;

namespace Pare.UnitTests.Services;

// The reminder job runs every hour; these pin down that each user is emailed once per payment,
// on the reminder day and from the reminder hour of their own time zone
public sealed class ReminderServiceTests
{
    private readonly Mock<ISubscriptionRepository> _repo = new();
    private readonly Mock<IUnsubscribeTokenRepository> _unsubscribeRepo = new();
    private readonly Mock<IEmailService> _email = new();
    private readonly Mock<ILogger<ReminderService>> _logger = new();

    private ReminderService ServiceAt(FixedTime time) =>
        new(_email.Object, _repo.Object, _unsubscribeRepo.Object, time, _logger.Object);

    private static int _nextId = 1;

    private static UserEntity User(string? timeZone, int daysBefore = 3, int hour = 9) => new()
    {
        Id = _nextId++,
        Email = $"user{_nextId}@test.com",
        Name = "Test",
        TimeZone = timeZone,
        ReminderDaysBefore = daysBefore,
        ReminderHour = hour,
        IsEmailVerified = true
    };

    private static Subscription Due(UserEntity user, DateOnly date) => new()
    {
        Id = _nextId++,
        Name = "Netflix",
        Price = 9.99m,
        Currency = "EUR",
        NextBillingDate = date,
        User = user,
        UserId = user.Id
    };

    private void Candidates(params Subscription[] subscriptions) =>
        _repo.Setup(r => r.GetReminderCandidatesAsync(It.IsAny<DateOnly>(), It.IsAny<DateOnly>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([.. subscriptions]);

    private void VerifyEmailed(UserEntity user, Times times) =>
        _email.Verify(e => e.SendReminderAsync(user.Email, It.IsAny<string>(), It.IsAny<IEnumerable<Subscription>>(),
            It.IsAny<string>(), It.IsAny<DateOnly>()), times);

    [Fact]
    public async Task NoCandidates_SendsNothing()
    {
        Candidates();

        await ServiceAt(FixedTime.At(2026, 12, 4, 8)).ExecuteAsync(default);

        _email.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task AtTheReminderHourInViennaWinter_Sends_AndMarksIt()
    {
        // 08:00 UTC is 09:00 in Vienna in December (UTC+1); the payment is 3 days later
        var user = User("Europe/Vienna");
        var subscription = Due(user, new DateOnly(2026, 12, 7));
        Candidates(subscription);

        await ServiceAt(FixedTime.At(2026, 12, 4, 8)).ExecuteAsync(default);

        _email.Verify(e => e.SendReminderAsync(user.Email, user.Name,
            It.Is<IEnumerable<Subscription>>(l => l.Single() == subscription), It.IsAny<string>(),
            new DateOnly(2026, 12, 4)), Times.Once);
        _repo.Verify(r => r.MarkRemindedAsync(It.Is<IEnumerable<int>>(ids => ids.Single() == subscription.Id), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task BeforeTheReminderHour_SendsNothing()
    {
        // 07:00 UTC is only 08:00 in Vienna
        Candidates(Due(User("Europe/Vienna"), new DateOnly(2026, 12, 7)));

        await ServiceAt(FixedTime.At(2026, 12, 4, 7)).ExecuteAsync(default);

        _email.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task SameUtcHour_IsDifferentForEachTimeZone()
    {
        // Both set to 09:00. At 13:00 UTC it is 08:00 in New York (UTC-5) and 14:00 in Vienna;
        // an hour later it is 09:00 in New York
        var newYork = User("America/New_York");
        var vienna = User("Europe/Vienna");
        Candidates(Due(newYork, new DateOnly(2026, 12, 7)), Due(vienna, new DateOnly(2026, 12, 7)));

        await ServiceAt(FixedTime.At(2026, 12, 4, 13)).ExecuteAsync(default);
        VerifyEmailed(newYork, Times.Never());   // 08:00 there: not yet
        VerifyEmailed(vienna, Times.Once());     // 14:00 there: the 09:00 hour has come

        await ServiceAt(FixedTime.At(2026, 12, 4, 14)).ExecuteAsync(default);
        VerifyEmailed(newYork, Times.Once());
    }

    [Fact]
    public async Task UsesTheUsersDate_NotTheUtcDate()
    {
        // 23:00 UTC on the 4th is already 08:00 on the 5th in Tokyo (UTC+9)
        var tokyo = User("Asia/Tokyo", daysBefore: 3, hour: 8);
        Candidates(Due(tokyo, new DateOnly(2026, 12, 8)));

        await ServiceAt(FixedTime.At(2026, 12, 4, 23)).ExecuteAsync(default);

        _email.Verify(e => e.SendReminderAsync(tokyo.Email, It.IsAny<string>(), It.IsAny<IEnumerable<Subscription>>(),
            It.IsAny<string>(), new DateOnly(2026, 12, 5)), Times.Once);
    }

    [Fact]
    public void AlreadyReminded_IsNotDueAgain()
    {
        var subscription = Due(User("Europe/Vienna"), new DateOnly(2026, 12, 7));
        subscription.LastReminderForDate = new DateOnly(2026, 12, 7);

        ReminderService.IsDue(subscription, FixedTime.At(2026, 12, 4, 10).GetUtcNow()).Should().BeFalse();
    }

    [Fact]
    public void ReminderForAnEarlierPayment_DoesNotBlockTheNextOne()
    {
        var subscription = Due(User("Europe/Vienna"), new DateOnly(2026, 12, 7));
        subscription.LastReminderForDate = new DateOnly(2026, 11, 7);

        ReminderService.IsDue(subscription, FixedTime.At(2026, 12, 4, 10).GetUtcNow()).Should().BeTrue();
    }

    [Fact]
    public void WithoutATimeZone_ViennaIsAssumed()
    {
        var subscription = Due(User(timeZone: null), new DateOnly(2026, 12, 7));

        ReminderService.IsDue(subscription, FixedTime.At(2026, 12, 4, 7).GetUtcNow()).Should().BeFalse(); // 08:00 Vienna
        ReminderService.IsDue(subscription, FixedTime.At(2026, 12, 4, 8).GetUtcNow()).Should().BeTrue();  // 09:00 Vienna
    }

    [Fact]
    public void TheDaysBeforeSettingIsUsed()
    {
        var subscription = Due(User("Europe/Vienna", daysBefore: 7), new DateOnly(2026, 12, 11));

        ReminderService.IsDue(subscription, FixedTime.At(2026, 12, 4, 8).GetUtcNow()).Should().BeTrue();
    }

    [Fact]
    public async Task WhenOneEmailFails_TheUsersAlreadyEmailedStayMarked()
    {
        // A retry of the job must not email the first user again
        var first = User("Europe/Vienna");
        var second = User("Europe/Vienna");
        var firstSub = Due(first, new DateOnly(2026, 12, 7));
        Candidates(firstSub, Due(second, new DateOnly(2026, 12, 7)));
        _email.Setup(e => e.SendReminderAsync(second.Email, It.IsAny<string>(), It.IsAny<IEnumerable<Subscription>>(),
                It.IsAny<string>(), It.IsAny<DateOnly>()))
            .ThrowsAsync(new InvalidOperationException("mail server down"));

        var act = () => ServiceAt(FixedTime.At(2026, 12, 4, 8)).ExecuteAsync(default);

        await act.Should().ThrowAsync<InvalidOperationException>();
        _repo.Verify(r => r.MarkRemindedAsync(It.Is<IEnumerable<int>>(ids => ids.Single() == firstSub.Id), It.IsAny<CancellationToken>()), Times.Once);
        _repo.Verify(r => r.MarkRemindedAsync(It.IsAny<IEnumerable<int>>(), It.IsAny<CancellationToken>()), Times.Once);
    }
}
