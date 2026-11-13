using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data
{
    public class AppDbContext :DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // Identity and audit
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<AppUser> Users => Set<AppUser>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        // Patient
        public DbSet<Patient> Patients => Set<Patient>();
        public DbSet<PatientConsent> PatientConsents => Set<PatientConsent>();
        // Slot and encounter
        public DbSet<Slot> Slots => Set<Slot>();
        public DbSet<Appointment> Appointments => Set<Appointment>();
        public DbSet<Encounter> Encounters => Set<Encounter>();
        // laboratory
        public DbSet<ObservationCode> ObservationCodes => Set<ObservationCode>();
        public DbSet<ReferenceRange> ReferenceRanges => Set<ReferenceRange>();
        public DbSet<LabOrder> LabOrders => Set<LabOrder>();
        public DbSet<LabOrderItem> LabOrderItems => Set<LabOrderItem>();
        public DbSet<Observation> Observations => Set<Observation>();
        // diagnoses
        public DbSet<Icd10> Icd10Codes => Set<Icd10>();
        public DbSet<Condition> Conditions => Set<Condition>();
        public DbSet<EncounterDiagnosis> EncounterDiagnoses => Set<EncounterDiagnosis>();
        public DbSet<ClinicalDocument> ClinicalDocuments => Set<ClinicalDocument>();
        // drugs
        public DbSet<Drug> Drugs => Set<Drug>();
        public DbSet<MedicationRequest> MedicationRequests => Set<MedicationRequest>();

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
