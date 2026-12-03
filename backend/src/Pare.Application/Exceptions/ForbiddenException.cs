namespace Pare.Application.Exceptions;

// 403: the user is signed in, but this action is not open to them (a demo account changing its password)
public sealed class ForbiddenException(string message) : Exception(message)
{
}
