using FluentAssertions;
using Moq;
using Pare.Application.Exceptions;
using Pare.Application.Interfaces;
using Pare.Application.User.Commands.StartDemo;
using Pare.Domain.Enums;
using UserEntity = Pare.Domain.Entities.User;

namespace Pare.UnitTests.Demo;

public sealed class StartDemoTests
{
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IJwtTokenService> _jwt = new();

    public StartDemoTests()
    {
        _jwt.Setup(j => j.GenerateToken(It.IsAny<int>(), It.IsAny<string>())).Returns("jwt");
        _users.Setup(u => u.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserEntity u, CancellationToken _) => u);
    }

    // The seed: dates relative to today must make sense on any day of the year

    [Theory]
    [InlineData(2026, 1, 31)]  // the 31st: months without it
    [InlineData(2028, 2, 29)]  // leap day
    [InlineData(2026, 12, 3)]
    public void Seed_OnAnyDay_HasStartsInThePastAndPaymentsFromToday(int year, int month, int day)
    {
        var today = new DateOnly(year, month, day);

        var subscriptions = DemoSeed.Create(today);

        subscriptions.Should().OnlyContain(s => s.StartDate <= today);
        subscriptions.Should().OnlyContain(s => s.NextBillingDate >= today);
        // Each payment date is the one the app itself would compute
        subscriptions.Should().OnlyContain(s => s.NextBillingDate == s.CalculateNextBillingDate(today.AddDays(-1)));
    }

    [Fact]
    public void Seed_ShowsEveryCycleAndSeveralCurrencies()
    {
        var subscriptions = DemoSeed.Create(new DateOnly(2026, 12, 3));

        subscriptions.Select(s => s.BillingCycle).Distinct().Should().BeEquivalentTo(Enum.GetValues<BillingCycle>());
        subscriptions.Select(s => s.Currency).Distinct().Should().HaveCountGreaterThan(1);
        subscriptions.Should().Contain(s => s.Status == Status.Active && s.NextBillingDate <= new DateOnly(2026, 12, 6),
            "the dashboard should have a payment due within days");
    }

    [Fact]
    public void Seed_ShowsTheNewerKindsOfSubscription()
    {
        var today = new DateOnly(2026, 12, 3);
        var subscriptions = DemoSeed.Create(today);

        subscriptions.Should().Contain(s => s.IsInTrial(today) && s.NextBillingDate == s.TrialEndsOn, "a running free trial");
        subscriptions.Should().Contain(s => s.EndsOn > today && s.Status == Status.Active, "one that will end");
        subscriptions.Should().Contain(s => s.Price == 0, "a free plan");
        subscriptions.Should().Contain(s => s.DateFlexDays > 0, "an approximate date");
        subscriptions.Should().OnlyContain(s => s.EndsOn == null || s.NextBillingDate <= s.EndsOn);
    }

    // The handler

    [Fact]
    public async Task StartDemo_CreatesAnUnverifiedDemoAccountThatExpiresIn24Hours()
    {
        UserEntity? created = null;
        _users.Setup(u => u.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<CancellationToken>()))
            .Callback((UserEntity u, CancellationToken _) => created = u)
            .ReturnsAsync((UserEntity u, CancellationToken _) => u);
        var handler = new StartDemoHandler(_users.Object, _jwt.Object);

        var result = await handler.Handle(new StartDemoCommand(), default);

        result.JwtToken.Should().Be("jwt");
        result.RefreshToken.Should().NotBeNullOrEmpty();
        created.Should().NotBeNull();
        created!.IsDemo.Should().BeTrue();
        created.Name.Should().Be("Demo");
        // Unverified: the reminder emails only go to verified addresses
        created.IsEmailVerified.Should().BeFalse();
        created.Email.Should().EndWith(".invalid");
        created.DemoExpiresAtUtc.Should().BeCloseTo(DateTime.UtcNow.AddHours(24), TimeSpan.FromMinutes(1));
        created.Subscriptions.Should().NotBeEmpty();
        created.RefreshTokens.Should().ContainSingle();
    }

    [Fact]
    public async Task StartDemo_WhenTooManyDemosAreLive_CreatesNothing()
    {
        _users.Setup(u => u.CountLiveDemosAsync(It.IsAny<CancellationToken>())).ReturnsAsync(StartDemoHandler.MaxLiveDemos);
        var handler = new StartDemoHandler(_users.Object, _jwt.Object);

        var act = () => handler.Handle(new StartDemoCommand(), default);

        await act.Should().ThrowAsync<TooManyRequestsException>();
        _users.Verify(u => u.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
