using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class Icd10Configuration : IEntityTypeConfiguration<Icd10>
    {
        public void Configure(EntityTypeBuilder<Icd10> builder)
        {
            builder.ToTable("icd10");

            builder.Property(i => i.Id).UseIdentityAlwaysColumn();
            builder.Property(i => i.Code).HasMaxLength(10).IsRequired();
            builder.Property(i => i.DisplaySk).HasMaxLength(255).IsRequired();

            builder.HasIndex(i => i.Code).IsUnique();
        }
    }
}
