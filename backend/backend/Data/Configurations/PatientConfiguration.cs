using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class PatientConfiguration : IEntityTypeConfiguration<Patient>
    {
        public void Configure(EntityTypeBuilder<Patient> builder)
        {
            builder.ToTable("patient", t =>
            {
                t.HasCheckConstraint("ck_patient_sex",
                    "sex IN ('male','female','other','unknown')");
                t.HasCheckConstraint("ck_patient_insurer_code",
                    "insurer_code IN ('24','25','27')");
            });

            builder.Property(p => p.Id).UseIdentityAlwaysColumn();

            builder.Property(p => p.Uuid)
                .HasDefaultValueSql("gen_random_uuid()")
                .ValueGeneratedOnAdd();

            builder.Property(p => p.BirthNumber).HasMaxLength(11);
            builder.Property(p => p.GivenName).HasMaxLength(100).IsRequired();
            builder.Property(p => p.FamilyName).HasMaxLength(100).IsRequired();
            builder.Property(p => p.BirthDate).HasColumnType("date");

            builder.Property(p => p.Sex).HasMaxLength(10).IsRequired();

            builder.Property(p => p.InsurerCode)
                .HasMaxLength(2)
                .IsFixedLength();                       // CHAR(2)

            builder.Property(p => p.Phone).HasMaxLength(30);
            builder.Property(p => p.Email).HasMaxLength(255);

            builder.Property(p => p.Active).HasDefaultValue(true);

            builder.Property(p => p.CreatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();
            builder.Property(p => p.UpdatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.OwnsOne(p => p.Address, a =>
            {
                a.ToJson("address");
                a.Property(x => x.Street).HasJsonPropertyName("street");
                a.Property(x => x.City).HasJsonPropertyName("city");
                a.Property(x => x.PostalCode).HasJsonPropertyName("postal_code");
                a.Property(x => x.Country).HasJsonPropertyName("country");
            });

            builder.HasOne(p => p.MergedInto)
                .WithMany()
                .HasForeignKey(p => p.MergedIntoId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(p => p.Uuid).IsUnique();
            builder.HasIndex(p => p.BirthNumber).IsUnique();
        }
    }
}
