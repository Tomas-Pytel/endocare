namespace backend.Models
{
    public static class SexValues
    {
        public const string Male = "male";
        public const string Female = "female";
        public const string Other = "other";
        public const string Unknown = "unknown";
    }

    public class Address
    {
        public string? Street { get; set; }
        public string? City { get; set; }
        public string? PostalCode { get; set; }
        public string? Country { get; set; }
    }

    public class Patient
    {
        public long Id { get; set; }
        public Guid Uuid { get; set; }
        public string? BirthNumber { get; set; }
        public string GivenName { get; set; } = string.Empty;
        public string FamilyName { get; set; } = string.Empty;
        public DateOnly BirthDate { get; set; }
        public string Sex { get; set; } = SexValues.Unknown;
        public string? InsurerCode { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public Address? Address { get; set; }
        public bool Active { get; set; } = true;
        public DateTimeOffset CreatedAt { get; set; }
        public DateTimeOffset UpdatedAt { get; set; }

        public long? MergedIntoId { get; set; }
        public Patient? MergedInto { get; set; }
    }
}
