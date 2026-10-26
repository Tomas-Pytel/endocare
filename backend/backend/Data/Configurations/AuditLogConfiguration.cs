using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class AuditLogConfiguration: IEntityTypeConfiguration<AuditLog>
    {
        public void Configure(EntityTypeBuilder<AuditLog> builder)
        {
            builder.ToTable("audit_log", t =>
            {
                t.HasCheckConstraint("ck_audit_log_action",
                    "action IN ('CREATE','READ','UPDATE','DELETE','LOGIN','LOGIN_FAILED','EXPORT')");
                t.HasCheckConstraint("ck_audit_log_outcome",
                    "outcome IN ('SUCCESS','DENIED','ERROR')");
            });

            builder.Property(a => a.Id).UseIdentityAlwaysColumn();

            builder.Property(a => a.OccurredAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.Property(a => a.ActorRole).HasMaxLength(20);
            builder.Property(a => a.Action).HasMaxLength(20).IsRequired();
            builder.Property(a => a.Outcome).HasMaxLength(10).IsRequired()
                .HasDefaultValue(AuditOutcome.Success);
            builder.Property(a => a.ResourceType).HasMaxLength(50);
            builder.Property(a => a.IpAddress).HasColumnType("inet");
            builder.Property(a => a.Detail).HasColumnType("jsonb");

            builder.HasOne(a => a.ActorUser)
                .WithMany()
                .HasForeignKey(a => a.ActorUserId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(a => new { a.PatientId, a.OccurredAt })
                .IsDescending(false, true)
                .HasDatabaseName("idx_audit_patient_time");

            builder.HasIndex(a => new { a.ActorUserId, a.OccurredAt })
                .IsDescending(false, true)
                .HasDatabaseName("idx_audit_user_time");
        }
    }
}
