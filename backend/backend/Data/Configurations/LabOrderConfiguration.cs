using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class LabOrderItemConfiguration : IEntityTypeConfiguration<LabOrderItem>
    {
        public void Configure(EntityTypeBuilder<LabOrderItem> builder)
        {
            builder.ToTable("lab_order_item");

            builder.HasKey(i => new { i.LabOrderId, i.CodeId });

            builder.HasOne(i => i.LabOrder)
                .WithMany(o => o.Items)
                .HasForeignKey(i => i.LabOrderId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(i => i.Code)
                .WithMany()
                .HasForeignKey(i => i.CodeId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class LabOrderConfiguration : IEntityTypeConfiguration<LabOrder>
    {
        public void Configure(EntityTypeBuilder<LabOrder> builder)
        {
            builder.ToTable("lab_order", t =>
            {
                t.HasCheckConstraint("ck_lab_order_status", "status IN ('active','completed')");
                t.HasCheckConstraint("ck_lab_order_priority", "priority IN ('routine','urgent')");
            });

            builder.Property(o => o.Id).UseIdentityAlwaysColumn();
            builder.Property(o => o.Status).HasMaxLength(10).IsRequired()
                .HasDefaultValue(LabOrderStatus.Active);
            builder.Property(o => o.Priority).HasMaxLength(10).IsRequired()
                .HasDefaultValue(LabOrderPriority.Routine);
            builder.Property(o => o.Fasting).IsRequired()
                .HasDefaultValue(false);
            builder.Property(o => o.SpecimenBarcode).HasMaxLength(50);

            builder.Property(o => o.RequestedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(o => o.Patient)
                .WithMany()
                .HasForeignKey(o => o.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Encounter)
                .WithMany()
                .HasForeignKey(o => o.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Requester)
                .WithMany()
                .HasForeignKey(o => o.RequesterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.CollectedBy)
                .WithMany()
                .HasForeignKey(o => o.CollectedById)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
