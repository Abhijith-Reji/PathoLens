using PathoLens.Auth.Helpers;
using PathoLens.Auth.Services;
using PathoLens.Data;
using PathoLens.Data.Models;
using PathoLens.Models;
using System;
using System.Configuration;
using System.Linq;
using System.Web.Http;

namespace PathoLens.Controllers
{
    [RoutePrefix("api/auth")]
    public class AuthController : ApiController
    {
        private readonly PathoLensDbContext _dbContext = new PathoLensDbContext();

        private TokenService CreateTokenService() => new TokenService(new Auth.Models.JwtSettings
        {
            Secret = ConfigurationManager.AppSettings["JwtSecret"],
            Issuer =  ConfigurationManager.AppSettings["JwtIssuer"],
            Audience = ConfigurationManager.AppSettings["JwtAudience"],
            ExpiryMinutes =  int.Parse(ConfigurationManager.AppSettings["JwtExpiryMinutes"])
        });


        [HttpPost]
        [Route("register")]
        public IHttpActionResult Register([FromBody] AuthRequest request)
        {
            if (request ==  null || string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
                return BadRequest("Username and password are required");

            if (_dbContext.Users.Any(u => u.Username == request.Username))
                return BadRequest("Username already exists.");

            var user = new User
            {
                Username = request.Username.Trim(),
                PasswordHash =  PasswordHasher.Hash(request.Password),
                Role = string.IsNullOrWhiteSpace(request.Role) ? "Pathologist" : request.Role,
                CreatedAt =  DateTime.UtcNow
            };

            _dbContext.Users.Add(user);
            _dbContext.SaveChanges();

            return Ok(new { user.Id, user.Username, user.Role });
        }

        [HttpPost]
        [Route("login")]
        public IHttpActionResult Login([FromBody] AuthRequest request)
        {
            if (request == null)
                return BadRequest("Invalid request.");
            var user = _dbContext.Users.FirstOrDefault(u => u.Username == request.Username);
            if (user == null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
                return Unauthorized();
            var token = CreateTokenService().GenerateToken(user.Id, user.Username, user.Role);
            return Ok(new { token, username = user.Username, role = user.Role });
        }

        [Authorize]
        [HttpGet]
        [Route("me")]
        public IHttpActionResult Me()
        {
            return Ok(new { username = User.Identity.Name, authenticated = User.Identity.IsAuthenticated });
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
                _dbContext.Dispose();
            base.Dispose(disposing);
        }
    }
}