using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class ObservationCodeConfiguration : IEntityTypeConfiguration<ObservationCode>
    {
        public void Configure(EntityTypeBuilder<ObservationCode> builder)
        {
            builder.ToTable("observation_code", t =>
                t.HasCheckConstraint("ck_observation_code_category",
                    "category IN ('vital-signs','laboratory','imaging')"));

            builder.Property(c => c.Id).UseIdentityAlwaysColumn();
            builder.Property(c => c.Code).HasMaxLength(30).IsRequired();
            builder.Property(c => c.DisplaySk).HasMaxLength(100).IsRequired();
            builder.Property(c => c.Category).HasMaxLength(15).IsRequired();
            builder.Property(c => c.Unit).HasMaxLength(20);

            builder.HasIndex(c => c.Code).IsUnique();
        }
    }
}
