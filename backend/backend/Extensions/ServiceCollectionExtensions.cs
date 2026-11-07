using backend.Services;
using backend.Services.Interfaces;


namespace backend.Extensions
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection AddApplicationServices(this IServiceCollection services)
        {

            services.AddScoped<IJwtTokenService, JwtTokenService>();
            services.AddScoped<ICodeListService, CodeListService>();
            services.AddHttpContextAccessor();
            services.AddScoped<IUserService, UserService>();
            services.AddScoped<IPatientService, PatientService>();
            services.AddScoped<IAppointmentService, AppointmentService>();
            services.AddScoped<IEncounterService, EncounterService>();
            services.AddScoped<IAuditLogService, AuditLogService>();
            services.AddScoped<IClinicalDocumentService, ClinicalDocumentService>();
            services.AddScoped<IObservationService, ObservationService>();
            services.AddScoped<ILabOrderService, LabOrderService>();
            return services;
        }
    }
}
