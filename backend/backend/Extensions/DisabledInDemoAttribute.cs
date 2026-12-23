using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace backend.Extensions
{
    // Returns 403 when Demo:Enabled is true, because the demo accounts are public.
    [AttributeUsage(AttributeTargets.Method)]
    public sealed class DisabledInDemoAttribute : Attribute, IResourceFilter
    {
        public void OnResourceExecuting(ResourceExecutingContext context)
        {
            var configuration = context.HttpContext.RequestServices.GetRequiredService<IConfiguration>();

            if (configuration.GetValue<bool>("Demo:Enabled"))
            {
                context.Result = new StatusCodeResult(StatusCodes.Status403Forbidden);
            }
        }

        public void OnResourceExecuted(ResourceExecutedContext context)
        {
        }
    }
}
