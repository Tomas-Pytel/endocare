using backend.Services;
using Microsoft.AspNetCore.Identity;

namespace backend.Extensions
{
    public static class ServiceCollectionExtensions
    {
        public static IServiceCollection AddApplicationServices(this IServiceCollection services)
        {

            services.AddScoped<IJwtTokenService, JwtTokenService>();
            return services;
        }
    }
}
