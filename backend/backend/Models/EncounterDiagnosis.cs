namespace backend.Models
{
    public class EncounterDiagnosis
    {
        public long EncounterId { get; set; }
        public Encounter? Encounter { get; set; }

        public long ConditionId { get; set; }
        public Condition? Condition { get; set; }
    }
}
