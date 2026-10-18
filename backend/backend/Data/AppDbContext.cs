using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data
{
    public class AppDbContext :DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Role> Roles => Set<Role>();
        public DbSet<AppUser> Users => Set<AppUser>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<Patient> Patients => Set<Patient>();
        public DbSet<PatientConsent> PatientConsents => Set<PatientConsent>();
        public DbSet<Slot> Slots => Set<Slot>();
        public DbSet<Appointment> Appointments => Set<Appointment>();
        public DbSet<Encounter> Encounters => Set<Encounter>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        }

        public override Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            foreach (var e in ChangeTracker.Entries<Patient>()
                         .Where(e => e.State == EntityState.Modified))
            {
                e.Entity.UpdatedAt = DateTimeOffset.UtcNow;
            }
            return base.SaveChangesAsync(ct);
        }
    }
}
