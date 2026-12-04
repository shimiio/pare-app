namespace Pare.Application.User.DTOs;

public sealed class UserDto
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Currency { get; set; } = string.Empty;
    public bool IsEmailVerified { get; set; }
    public bool IsDemo { get; set; }
    public DateTime? DemoExpiresAtUtc { get; set; }
    // Null until the app has sent the browser's zone; the frontend fills it in then
    public string? TimeZone { get; set; }
    public int ReminderDaysBefore { get; set; }
    public int ReminderHour { get; set; }
}
