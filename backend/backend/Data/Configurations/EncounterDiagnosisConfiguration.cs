using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class EncounterDiagnosisConfiguration : IEntityTypeConfiguration<EncounterDiagnosis>
    {
        public void Configure(EntityTypeBuilder<EncounterDiagnosis> builder)
        {
            builder.ToTable("encounter_diagnosis");

            builder.HasKey(d => new { d.EncounterId, d.ConditionId });

            builder.HasOne(d => d.Encounter)
                .WithMany()
                .HasForeignKey(d => d.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(d => d.Condition)
                .WithMany()
                .HasForeignKey(d => d.ConditionId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
