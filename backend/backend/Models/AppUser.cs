namespace backend.Models
{
    public static class UserStatus
    {
        public const string Active = "active";
        public const string Disabled = "disabled";
    }

    public class AppUser
    {
        public long Id { get; set; }
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string GivenName { get; set; } = string.Empty;
        public string FamilyName { get; set; } = string.Empty;
        public string? LicenseNumber { get; set; }
        public string? Specialty { get; set; }
        public string Status { get; set; } = UserStatus.Active;
        public DateTimeOffset? LastLoginAt { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        // FK
        public short RoleId { get; set; }
        public Role? Role { get; set; }
    }
}
