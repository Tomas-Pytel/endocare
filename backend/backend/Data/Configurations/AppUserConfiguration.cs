using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
    {
        public void Configure(EntityTypeBuilder<AppUser> builder)
        {
            builder.ToTable("app_user", t =>
                t.HasCheckConstraint("ck_app_user_status", "status IN ('active', 'disabled')"));

            builder.Property(u => u.Id).UseIdentityAlwaysColumn();

            builder.Property(u => u.Email).HasMaxLength(255).IsRequired();
            builder.Property(u => u.PasswordHash).HasMaxLength(255).IsRequired();
            builder.Property(u => u.GivenName).HasMaxLength(100).IsRequired();
            builder.Property(u => u.FamilyName).HasMaxLength(100).IsRequired();
            builder.Property(u => u.LicenseNumber).HasMaxLength(20);
            builder.Property(u => u.Specialty).HasMaxLength(100);

            builder.Property(u => u.Status)
                .HasMaxLength(10)
                .IsRequired()
                .HasDefaultValue(UserStatus.Active);

            builder.Property(u => u.CreatedAt)
                .HasDefaultValueSql("now()")
                .ValueGeneratedOnAdd();

            builder.HasOne(u => u.Role)
                .WithMany()
                .HasForeignKey(u => u.RoleId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasIndex(u => u.Email).IsUnique();
        }
    }
}
