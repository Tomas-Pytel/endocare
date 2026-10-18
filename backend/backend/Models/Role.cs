namespace backend.Models
{
    public class Role
    {
        public short Id { get; set; }
        public string Code { get; set; } = string.Empty;   // ADMIN, DOCTOR, NURSE, RECEPTION
        public string Name { get; set; } = string.Empty;
    }
}
