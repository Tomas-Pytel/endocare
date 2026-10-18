namespace backend.Models
{
    public static class SlotStatus
    {
        public const string Free = "free";
        public const string Busy = "busy";
        public const string Blocked = "blocked";
    }

    public class Slot
    {
        public long Id { get; set; }
        public DateTimeOffset StartAt { get; set; }
        public DateTimeOffset EndAt { get; set; }
        public string Status { get; set; } = SlotStatus.Free;

        // FK
        public long DoctorId { get; set; }
        public AppUser? Doctor { get; set; }
    }
}
