using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class ClinicalDocumentConfiguration : IEntityTypeConfiguration<ClinicalDocument>
    {
        public void Configure(EntityTypeBuilder<ClinicalDocument> builder)
        {
            builder.ToTable("clinical_document", t =>
                t.HasCheckConstraint("ck_clinical_document_status",
                    "status IN ('draft','final')"));

            builder.Property(d => d.Id).UseIdentityAlwaysColumn();

            builder.Property(d => d.Status).HasMaxLength(16).IsRequired()
                .HasDefaultValue(ClinicalDocumentStatus.Draft);
            builder.Property(d => d.Content).HasColumnType("jsonb").IsRequired();
            builder.Property(d => d.Version).HasDefaultValue(1);

            builder.Property(d => d.CreatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(d => d.Patient)
                .WithMany()
                .HasForeignKey(d => d.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(d => d.Encounter)
                .WithMany()
                .HasForeignKey(d => d.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(d => d.Author)
                .WithMany()
                .HasForeignKey(d => d.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(d => d.Previous)
                .WithMany()
                .HasForeignKey(d => d.PreviousId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(d => d.PatientId)
                .HasDatabaseName("idx_clinical_document_patient");

            builder.HasIndex(d => d.EncounterId)
                .HasDatabaseName("idx_clinical_document_encounter");
        }
    }
}
