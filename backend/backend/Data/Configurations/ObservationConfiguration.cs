using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class ObservationConfiguration : IEntityTypeConfiguration<Observation>
    {
        public void Configure(EntityTypeBuilder<Observation> builder)
        {
            builder.ToTable("observation", t =>
            {
                t.HasCheckConstraint("ck_observation_interpretation",
                    "interpretation IN ('L','N','H')");
                t.HasCheckConstraint("ck_observation_status",
                    "status IN ('preliminary', 'final', 'corrected', 'entered_in_error')");
            });

            builder.Property(o => o.Id).UseIdentityAlwaysColumn();

            builder.Property(o => o.ValueNum).HasPrecision(14, 4);
            builder.Property(o => o.Status)
                .HasMaxLength(20)
                .IsRequired()
                .HasDefaultValue(ObservationStatus.Final);
            builder.Property(o => o.IssuedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.Property(o => o.Interpretation)
                .HasMaxLength(2)
                .ValueGeneratedOnAdd();
            builder.Property(o => o.RefLow).HasPrecision(14, 4).ValueGeneratedOnAdd();
            builder.Property(o => o.RefHigh).HasPrecision(14, 4).ValueGeneratedOnAdd();

            builder.HasOne(o => o.Patient)
                .WithMany()
                .HasForeignKey(o => o.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Code)
                .WithMany()
                .HasForeignKey(o => o.CodeId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Encounter)
                .WithMany()
                .HasForeignKey(o => o.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.LabOrder)
                .WithMany()
                .HasForeignKey(o => o.LabOrderId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Performer)
                .WithMany()
                .HasForeignKey(o => o.PerformerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(o => new { o.PatientId, o.CodeId, o.EffectiveAt })
                .IsDescending(false, false, true)
                .HasDatabaseName("idx_observation_graph");
        }
    }
}
