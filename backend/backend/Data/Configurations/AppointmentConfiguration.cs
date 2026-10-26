using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
    {
        public void Configure(EntityTypeBuilder<Appointment> builder)
        {
            builder.ToTable("appointment", t =>
                t.HasCheckConstraint("ck_appointment_status",
                    "status IN ('booked','arrived','fulfilled','cancelled','noshow')"));

            builder.Property(a => a.Id).UseIdentityAlwaysColumn();
            builder.Property(a => a.Status).HasMaxLength(10).IsRequired()
                .HasDefaultValue(AppointmentStatus.Booked);
            builder.Property(a => a.Reason).HasMaxLength(255);
            builder.Property(a => a.Note).HasMaxLength(255);

            builder.Property(a => a.CreatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(a => a.Patient)
                .WithMany()
                .HasForeignKey(a => a.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(a => a.Slot)
                .WithMany()
                .HasForeignKey(a => a.SlotId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(a => a.BookedBy)
                .WithMany()
                .HasForeignKey(a => a.BookedById)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(a => a.SlotId)
                .IsUnique()
                .HasFilter("status NOT IN ('cancelled', 'noshow')")
                .HasDatabaseName("uq_appointment_active_slot");
        }
    }
}
