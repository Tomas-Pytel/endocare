namespace backend.Models
{
    public static class AppointmentStatus
    {
        public const string Booked = "booked";
        public const string Arrived = "arrived";
        public const string Fulfilled = "fulfilled";
        public const string Cancelled = "cancelled";
        public const string NoShow = "noshow";
    }

    public class Appointment
    {
        public long Id { get; set; }
        public string Status { get; set; } = AppointmentStatus.Booked;
        public string? Reason { get; set; }
        public string? Note { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public long SlotId { get; set; }
        public Slot? Slot { get; set; }

        // FK
        public long BookedById { get; set; }
        public AppUser? BookedBy { get; set; }
    }
}
