using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class DrugConfiguration : IEntityTypeConfiguration<Drug>
    {
        public void Configure(EntityTypeBuilder<Drug> builder)
        {
            builder.ToTable("drug");

            builder.Property(d => d.Id).UseIdentityAlwaysColumn();
            builder.Property(d => d.SuklCode).HasMaxLength(10).IsRequired();
            builder.Property(d => d.Name).HasMaxLength(255).IsRequired();
            builder.Property(d => d.Supplement).HasMaxLength(255);
            builder.Property(d => d.AtcCode).HasMaxLength(7);
            builder.Property(d => d.ActiveSubstance).HasMaxLength(255);
            builder.Property(d => d.Strength).HasMaxLength(100);
            builder.Property(d => d.IsActive).HasDefaultValue(true);

            builder.HasIndex(d => d.SuklCode).IsUnique();
        }
    }
}
