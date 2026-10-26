namespace backend.Models
{
    public static class EncounterClassCode
    {
        public const string Consultation = "consultation";
        public const string BloodDraw = "blood_draw";
    }

    public static class EncounterStatus
    {
        public const string Arrived = "arrived";
        public const string InProgress = "in_progress";
        public const string Finished = "finished";
        public const string Cancelled = "cancelled";
    }
    public class Encounter
    {
        public long Id { get; set; }
        public string EncounterClass { get; set; } = EncounterClassCode.Consultation;
        public string Status { get; set; } = EncounterStatus.Arrived;
        public DateTimeOffset ArrivedAt { get; set; }
        public DateTimeOffset? StartedAt { get; set; }
        public string? Reason { get; set; }
        public string? MedicalReport { get; set; }
        public bool IsClosed { get; set; }
        public DateTimeOffset? ClosedAt { get; set; }

        // FK
        public long PatientId { get; set; }
        public Patient? Patient { get; set; }

        // FK
        public long? AppointmentId { get; set; }
        public Appointment? Appointment { get; set; }

        // FK
        public long? DoctorId { get; set; }
        public AppUser? Doctor { get; set; }

        // FK
        public long? NurseId { get; set; }
        public AppUser? Nurse { get; set; }

        public long? ParentEncounterId { get; set; }
        public Encounter? ParentEncounter { get; set; }
    }
}
