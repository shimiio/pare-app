using FluentAssertions;
using Pare.Application.User.Commands.UpdateUserTimeZone;
using Pare.Application.User.DTOs;
using UserEntity = Pare.Domain.Entities.User;

namespace Pare.UnitTests.User;

public sealed class LocalTimeTests
{
    private static readonly DateTimeOffset WinterNoonUtc = new(2026, 12, 4, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset SummerNoonUtc = new(2026, 7, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Vienna_FollowsDaylightSavingTime()
    {
        var user = new UserEntity { TimeZone = "Europe/Vienna" };

        user.LocalNow(WinterNoonUtc).Hour.Should().Be(13); // UTC+1
        user.LocalNow(SummerNoonUtc).Hour.Should().Be(14); // UTC+2
    }

    [Fact]
    public void NoOrUnknownTimeZone_FallsBackToVienna()
    {
        new UserEntity { TimeZone = null }.LocalNow(WinterNoonUtc).Hour.Should().Be(13);
        new UserEntity { TimeZone = "Mars/Olympus_Mons" }.LocalNow(WinterNoonUtc).Hour.Should().Be(13);
    }

    [Theory]
    [InlineData("Europe/Vienna", true)]
    [InlineData("America/New_York", true)]
    [InlineData("Asia/Kolkata", true)]
    [InlineData("UTC", true)]
    [InlineData("W. Europe Standard Time", false)] // a Windows id: the browser could not use it
    [InlineData("Mars/Olympus_Mons", false)]
    [InlineData("", false)]
    public void TimeZoneValidator_AcceptsOnlyKnownIanaIds(string id, bool valid)
    {
        var result = new UpdateUserTimeZoneCommandValidator()
            .Validate(new UpdateUserTimeZoneCommand(1, new UpdateTimeZoneDto { TimeZone = id }));

        result.IsValid.Should().Be(valid);
    }
}
