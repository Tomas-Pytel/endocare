using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class MedicationRequestConfiguration : IEntityTypeConfiguration<MedicationRequest>
    {
        public void Configure(EntityTypeBuilder<MedicationRequest> builder)
        {
            builder.ToTable("medication_request", t =>
                t.HasCheckConstraint("ck_medication_request_status",
                    "status IN ('active','stopped','completed','entered_in_error')"));

            builder.Property(m => m.Id).UseIdentityAlwaysColumn();

            builder.Property(m => m.Status).HasMaxLength(16).IsRequired()
                .HasDefaultValue(MedicationStatus.Active);
            builder.Property(m => m.DosageText).HasMaxLength(255).IsRequired();
            builder.Property(m => m.Packs).HasDefaultValue((short)1);
            builder.Property(m => m.IsChronic).HasDefaultValue(false);

            builder.Property(m => m.CreatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(m => m.Patient)
                .WithMany()
                .HasForeignKey(m => m.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(m => m.Encounter)
                .WithMany()
                .HasForeignKey(m => m.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(m => m.Prescriber)
                .WithMany()
                .HasForeignKey(m => m.PrescriberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(m => m.Drug)
                .WithMany()
                .HasForeignKey(m => m.DrugId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(m => m.PreviousRequest)
                .WithMany()
                .HasForeignKey(m => m.PreviousRequestId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
