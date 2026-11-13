using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class RoleConfiguration : IEntityTypeConfiguration<Role>
    {
        public void Configure(EntityTypeBuilder<Role> builder)
        {
            builder.ToTable("role");

            builder.Property(r => r.Id).UseIdentityAlwaysColumn();
            builder.Property(r => r.Code).HasMaxLength(20).IsRequired();
            builder.Property(r => r.Name).HasMaxLength(50).IsRequired();

            builder.HasIndex(r => r.Code).IsUnique();
        }
    }
}
