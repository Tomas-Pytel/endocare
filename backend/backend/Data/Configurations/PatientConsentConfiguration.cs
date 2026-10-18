using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class PatientConsentConfiguration:IEntityTypeConfiguration<PatientConsent>
    {
        public void Configure(EntityTypeBuilder<PatientConsent> builder)
        {
            builder.ToTable("patient_consent", t =>
                t.HasCheckConstraint("ck_patient_consent_scope",
                    "scope IN ('treatment','data_processing','ezdravie_share')"));

            builder.Property(c => c.Id).UseIdentityAlwaysColumn();
            builder.Property(c => c.Scope).HasMaxLength(20).IsRequired();
            builder.Property(c => c.PolicyVersion).HasMaxLength(20);

            builder.Property(c => c.GrantedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(c => c.Patient)
                .WithMany()
                .HasForeignKey(c => c.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
