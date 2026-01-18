using System.Text.Json.Serialization;

namespace BattleTanks_Backend;

public class IncomingMessage
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;
    
    [JsonPropertyName("playerName")]
    public string? PlayerName { get; set; }
    
    [JsonPropertyName("x")]
    public double? X { get; set; }
    
    [JsonPropertyName("y")]
    public double? Y { get; set; }
    
    [JsonPropertyName("message")]
    public string? Message { get; set; }
}

public class OutgoingMessage
{
    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;
}

public class PlayerJoinedMessage : OutgoingMessage
{
    [JsonPropertyName("playerId")]
    public string PlayerId { get; set; } = string.Empty;
    
    [JsonPropertyName("playerName")]
    public string PlayerName { get; set; } = string.Empty;
    
    [JsonPropertyName("players")]
    public List<PlayerInfo> Players { get; set; } = new();
}

public class PlayerMovedMessage : OutgoingMessage
{
    [JsonPropertyName("playerId")]
    public string PlayerId { get; set; } = string.Empty;
    
    [JsonPropertyName("x")]
    public double X { get; set; }
    
    [JsonPropertyName("y")]
    public double Y { get; set; }
}

public class ChatMessage : OutgoingMessage
{
    [JsonPropertyName("playerId")]
    public string PlayerId { get; set; } = string.Empty;
    
    [JsonPropertyName("playerName")]
    public string PlayerName { get; set; } = string.Empty;
    
    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;
}

public class PlayerLeftMessage : OutgoingMessage
{
    [JsonPropertyName("playerId")]
    public string PlayerId { get; set; } = string.Empty;
}

public class PlayerInfo
{
    [JsonPropertyName("playerId")]
    public string PlayerId { get; set; } = string.Empty;
    
    [JsonPropertyName("playerName")]
    public string PlayerName { get; set; } = string.Empty;
}
