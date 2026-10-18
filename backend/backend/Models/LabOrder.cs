namespace backend.Models
{
    public static class LabOrderStatus
    {
        public const string Active = "active";
        public const string Completed = "completed";
    }

    public class LabOrderItem
    {
        public long LabOrderId { get; set; }
        public LabOrder? LabOrder { get; set; }

        public short CodeId { get; set; }
        public ObservationCode? Code { get; set; }
    }

    public class LabOrder
    {
        public long Id { get; set; }
        public string Status { get; set; } = LabOrderStatus.Active;
        public DateTimeOffset RequestedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public long EncounterId { get; set; }
        public Encounter? Encounter { get; set; }

        // FK
        public long RequesterId { get; set; }
        public AppUser? Requester { get; set; }

        public ICollection<LabOrderItem> Items { get; set; } = new List<LabOrderItem>();
    }
}
