using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class ConditionConfiguration : IEntityTypeConfiguration<Condition>
    {
        public void Configure(EntityTypeBuilder<Condition> builder)
        {
            builder.ToTable("condition", t =>
                t.HasCheckConstraint("ck_condition_clinical_status",
                    "clinical_status IN ('active','resolved')"));

            builder.Property(c => c.Id).UseIdentityAlwaysColumn();

            builder.Property(c => c.Icd10Id).HasColumnName("icd10_id");
            builder.Property(c => c.OnsetDate)
                .HasColumnName("onset_date")
                .HasColumnType("date");
            builder.Property(c => c.Note).HasMaxLength(255);

            builder.Property(c => c.ClinicalStatus).HasMaxLength(10).IsRequired()
                .HasDefaultValue(ConditionStatus.Active);

            builder.Property(c => c.RecordedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(c => c.Patient)
                .WithMany()
                .HasForeignKey(c => c.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(c => c.Icd10)
                .WithMany()
                .HasForeignKey(c => c.Icd10Id)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(c => c.RecordedBy)
                .WithMany()
                .HasForeignKey(c => c.RecordedById)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
