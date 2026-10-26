namespace backend.Models
{
    public static class RoleCode
    {
        public const string Admin = "ADMIN";
        public const string Doctor = "DOCTOR";
        public const string Nurse = "NURSE";
        public const string Reception = "RECEPTION";
    }

    public class Role
    {
        public short Id { get; set; }
        public string Code { get; set; } = string.Empty;   // ADMIN, DOCTOR, NURSE, RECEPTION
        public string Name { get; set; } = string.Empty;
    }
}
