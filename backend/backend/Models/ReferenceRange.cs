namespace backend.Models
{
    public class ReferenceRange
    {
        public int Id { get; set; }
        public string? Sex { get; set; }
        public int AgeMinDays { get; set; }
        public int? AgeMaxDays { get; set; }
        public decimal? Low { get; set; }
        public decimal? High { get; set; }

        // FK
        public short CodeId { get; set; }
        public ObservationCode? Code { get; set; }
    }
}
