using Microsoft.IdentityModel.Tokens;
using Microsoft.Owin;
using Microsoft.Owin.Cors;
using Microsoft.Owin.Security;
using Microsoft.Owin.Security.Jwt;
using Owin;
using System.Configuration;
using System.Text;

[assembly: OwinStartup(typeof(PathoLens.Startup))]
namespace PathoLens
{
    public class Startup
    {
        /// <summary>
        /// Method to Configure the Jwt Bearer Configuration
        /// </summary>
        /// <param name="app">Represents the builder</param>
        public void Configuration(IAppBuilder app)
        {
            app.UseCors(CorsOptions.AllowAll);

            var issuer = ConfigurationManager.AppSettings["JwtIssuer"];
            var audience = ConfigurationManager.AppSettings["JwtAudience"];
            var secret = Encoding.UTF8.GetBytes(ConfigurationManager.AppSettings["JwtSecret"]);

            app.UseJwtBearerAuthentication(new JwtBearerAuthenticationOptions
            {
                AuthenticationMode =  AuthenticationMode.Active,
                TokenValidationParameters =  new TokenValidationParameters
                {
                    ValidateIssuer =  true,
                    ValidateAudience = true,
                    ValidateIssuerSigningKey =  true,
                    ValidIssuer =  issuer,
                    ValidAudience =  audience,
                    IssuerSigningKey =  new SymmetricSecurityKey(secret)
                }
            });
        }
    }
}