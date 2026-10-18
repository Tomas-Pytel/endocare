using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace backend.Data.Configurations
{
    public class ReferenceRangeConfiguration : IEntityTypeConfiguration<ReferenceRange>
    {
        public void Configure(EntityTypeBuilder<ReferenceRange> builder)
        {
            builder.ToTable("reference_range", t =>
                t.HasCheckConstraint("ck_reference_range_sex", "sex IN ('male','female')"));

            builder.Property(r => r.Id).UseIdentityAlwaysColumn();
            builder.Property(r => r.Sex).HasMaxLength(6);
            builder.Property(r => r.AgeMinDays).HasDefaultValue(0);
            builder.Property(r => r.Low).HasPrecision(14, 4);
            builder.Property(r => r.High).HasPrecision(14, 4);

            builder.HasOne(r => r.Code)
                .WithMany()
                .HasForeignKey(r => r.CodeId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
