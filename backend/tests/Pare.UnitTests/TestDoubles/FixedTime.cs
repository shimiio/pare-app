namespace Pare.UnitTests.TestDoubles;

// A clock stopped at one moment, so a test can say "it is 09:00 in Vienna now"
public sealed class FixedTime(DateTimeOffset utcNow) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => utcNow;

    public static FixedTime At(int year, int month, int day, int hour, int minute = 0) =>
        new(new DateTimeOffset(year, month, day, hour, minute, 0, TimeSpan.Zero));
}
