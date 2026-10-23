namespace backend.Dtos
{
    public record LoginRequest(string Email, string Password);
    public record LoginResponse(
        DateTimeOffset ExpiresAt,
        string Role,
        string GivenName,
        string FamilyName);
    public record MeResponse(string Id, string Name, string Email, string Role);

    public static class AuthCookie
    {
        public const string Name = "endocare_auth";
    }
}
