using Microsoft.IdentityModel.Tokens;
using PathoLens.Auth.Models;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace PathoLens.Auth.Services
{
    public class TokenService
    {
        private readonly JwtSettings _settings;
        public TokenService(JwtSettings settings)
        {
            this._settings = settings;
        }

        /// <summary>
        /// Method to generate a JWT token for a user based on their ID, username, and role. The token is signed using the secret key specified in the JwtSettings and includes claims for the user's ID, username, role, and a unique identifier (JTI). The token is set to expire after a specified number of minutes defined in the JwtSettings.
        /// </summary>
        /// <param name="userId">Represents the user's ID</param>
        /// <param name="username">Represents the user's username</param>
        /// <param name="role">Represents the user's role</param>
        /// <returns>The generated JWT token</returns>
        public string GenerateToken(int userId, string username, string role)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_settings.Secret));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, username),
                new Claim(ClaimTypes.Role, role),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: _settings.Issuer,
                audience: _settings.Audience,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(_settings.ExpiryMinutes),
                signingCredentials: creds
                );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
