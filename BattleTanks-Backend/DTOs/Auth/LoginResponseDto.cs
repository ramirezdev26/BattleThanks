namespace BattleTanks_Backend.DTOs.Auth;

public class LoginResponseDto
{
    public required string Token { get; set; }
    
    public DateTime ExpiresAt { get; set; }
    
    public int UserId { get; set; }
    
    public required string Username { get; set; }
    
    public required string Email { get; set; }
}
