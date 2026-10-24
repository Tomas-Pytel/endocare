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
            return services;
        }
    }
}
