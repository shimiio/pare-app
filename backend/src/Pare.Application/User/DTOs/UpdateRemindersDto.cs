namespace Pare.Application.User.DTOs;

public sealed class UpdateRemindersDto
{
    public int DaysBefore { get; set; }
    public int Hour { get; set; }
}
