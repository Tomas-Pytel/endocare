using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class SlotConfiguration : IEntityTypeConfiguration<Slot>
    {
        public void Configure(EntityTypeBuilder<Slot> builder)
        {
            builder.ToTable("slot", t =>
            {
                t.HasCheckConstraint("ck_slot_status", "status IN ('free','busy','blocked')");
                t.HasCheckConstraint("ck_slot_end_after_start", "end_at > start_at");
            });

            builder.Property(s => s.Id).UseIdentityAlwaysColumn();
            builder.Property(s => s.Status).HasMaxLength(10).IsRequired()
                .HasDefaultValue(SlotStatus.Free);

            builder.HasOne(s => s.Doctor)
                .WithMany()
                .HasForeignKey(s => s.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(s => new { s.DoctorId, s.StartAt }).IsUnique();
        }
    }
}
