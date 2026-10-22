using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class EncounterConfiguration : IEntityTypeConfiguration<Encounter>
    {
        public void Configure(EntityTypeBuilder<Encounter> builder)
        {
            builder.ToTable("encounter", t =>
            {
                t.HasCheckConstraint("ck_encounter_class", "class IN ('consultation','blood_draw')");
                t.HasCheckConstraint("ck_encounter_status",
                    "status IN ('arrived','in_progress','finished','cancelled')");
            });

            builder.Property(e => e.Id).UseIdentityAlwaysColumn();

            builder.Property(e => e.EncounterClass)
                .HasColumnName("class")
                .HasMaxLength(15)
                .IsRequired()
                .HasDefaultValue(EncounterClassCode.Consultation);

            builder.Property(e => e.Status).HasMaxLength(15).IsRequired()
                .HasDefaultValue(EncounterStatus.Arrived);

            builder.Property(e => e.ArrivedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.Property(e => e.Reason).HasMaxLength(255);
            builder.Property(e => e.MedicalReport).HasColumnType("text");
            builder.Property(e => e.IsClosed).HasDefaultValue(false);

            builder.HasOne(e => e.Patient)
                .WithMany()
                .HasForeignKey(e => e.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Appointment)
                .WithMany()
                .HasForeignKey(e => e.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Doctor)
                .WithMany()
                .HasForeignKey(e => e.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.Nurse)
                .WithMany()
                .HasForeignKey(e => e.NurseId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(e => e.ParentEncounter)
                .WithMany()
                .HasForeignKey(e => e.ParentEncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(e => e.ArrivedAt)
                .HasFilter("status = 'arrived'")
                .HasDatabaseName("idx_encounter_waiting");
        }
    }
}
