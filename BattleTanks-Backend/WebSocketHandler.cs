using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;

namespace BattleTanks_Backend;

public class WebSocketHandler
{
    private static readonly ConcurrentDictionary<string, PlayerConnection> _connections = new();
    private readonly ILogger<WebSocketHandler> _logger;

    public WebSocketHandler(ILogger<WebSocketHandler> logger)
    {
        _logger = logger;
    }

    public async Task HandleWebSocketAsync(WebSocket webSocket)
    {
        var playerId = Guid.NewGuid().ToString();
        var playerName = string.Empty;
        
        _logger.LogInformation($"Nueva conexión WebSocket. PlayerId: {playerId}");

        var connection = new PlayerConnection
        {
            PlayerId = playerId,
            WebSocket = webSocket
        };

        var buffer = new byte[1024 * 4];

        try
        {
            while (webSocket.State == WebSocketState.Open)
            {
                var result = await webSocket.ReceiveAsync(
                    new ArraySegment<byte>(buffer), 
                    CancellationToken.None);

                if (result.MessageType == WebSocketMessageType.Close)
                {
                    await HandleDisconnection(playerId, playerName);
                    break;
                }

                if (result.MessageType == WebSocketMessageType.Text)
                {
                    var messageJson = Encoding.UTF8.GetString(buffer, 0, result.Count);
                    _logger.LogInformation($"Mensaje recibido de {playerId}: {messageJson}");

                    var message = JsonSerializer.Deserialize<IncomingMessage>(messageJson);
                    
                    if (message != null)
                    {
                        switch (message.Type)
                        {
                            case "join":
                                playerName = await HandleJoin(playerId, message.PlayerName ?? "Player", connection);
                                break;
                            
                            case "move":
                                await HandleMove(playerId, message.X ?? 0, message.Y ?? 0);
                                break;
                            
                            case "chat":
                                await HandleChat(playerId, playerName, message.Message ?? "");
                                break;
                        }
                    }
                }
            }
        }
        catch (WebSocketException ex)
        {
            _logger.LogError($"WebSocket error para {playerId}: {ex.Message}");
        }
        catch (Exception ex)
        {
            _logger.LogError($"Error inesperado para {playerId}: {ex.Message}");
        }
        finally
        {
            if (_connections.TryRemove(playerId, out _))
            {
                await HandleDisconnection(playerId, playerName);
            }
            
            if (webSocket.State == WebSocketState.Open)
            {
                await webSocket.CloseAsync(
                    WebSocketCloseStatus.NormalClosure, 
                    "Conexión cerrada", 
                    CancellationToken.None);
            }
            
            webSocket.Dispose();
            _logger.LogInformation($"Conexión cerrada para {playerId}");
        }
    }

    private async Task<string> HandleJoin(string playerId, string playerName, PlayerConnection connection)
    {
        connection.PlayerName = playerName;
        _connections[playerId] = connection;
        
        _logger.LogInformation($"Jugador {playerName} ({playerId}) se unió al juego");

        var players = _connections.Values
            .Select(c => new PlayerInfo 
            { 
                PlayerId = c.PlayerId, 
                PlayerName = c.PlayerName 
            })
            .ToList();

        var joinMessage = new PlayerJoinedMessage
        {
            Type = "player-joined",
            PlayerId = playerId,
            PlayerName = playerName,
            Players = players
        };

        await BroadcastMessage(joinMessage);
        return playerName;
    }

    private async Task HandleMove(string playerId, double x, double y)
    {
        _logger.LogInformation($"Jugador {playerId} se movió a ({x}, {y})");

        var moveMessage = new PlayerMovedMessage
        {
            Type = "player-moved",
            PlayerId = playerId,
            X = x,
            Y = y
        };

        await BroadcastMessage(moveMessage);
    }

    private async Task HandleChat(string playerId, string playerName, string message)
    {
        if (string.IsNullOrWhiteSpace(message))
            return;

        _logger.LogInformation($"Chat de {playerName} ({playerId}): {message}");

        var chatMessage = new ChatMessage
        {
            Type = "chat-message",
            PlayerId = playerId,
            PlayerName = playerName,
            Message = message
        };

        await BroadcastMessage(chatMessage);
    }

    private async Task HandleDisconnection(string playerId, string playerName)
    {
        if (string.IsNullOrEmpty(playerName))
            return;

        _logger.LogInformation($"Jugador {playerName} ({playerId}) se desconectó");

        var leftMessage = new PlayerLeftMessage
        {
            Type = "player-left",
            PlayerId = playerId
        };

        await BroadcastMessage(leftMessage, playerId);
    }

    private async Task BroadcastMessage(object message, string? excludePlayerId = null)
    {
        var messageJson = JsonSerializer.Serialize(message);
        var messageBytes = Encoding.UTF8.GetBytes(messageJson);

        var tasks = _connections.Values
            .Where(c => c.PlayerId != excludePlayerId && c.WebSocket.State == WebSocketState.Open)
            .Select(async connection =>
            {
                try
                {
                    await connection.WebSocket.SendAsync(
                        new ArraySegment<byte>(messageBytes),
                        WebSocketMessageType.Text,
                        true,
                        CancellationToken.None);
                }
                catch (Exception ex)
                {
                    _logger.LogError($"Error enviando mensaje a {connection.PlayerId}: {ex.Message}");
                }
            })
            .ToList();

        await Task.WhenAll(tasks);
        
        _logger.LogInformation($"Mensaje broadcast enviado a {tasks.Count} jugadores: {messageJson}");
    }

    private class PlayerConnection
    {
        public string PlayerId { get; set; } = string.Empty;
        public string PlayerName { get; set; } = string.Empty;
        public WebSocket WebSocket { get; set; } = null!;
    }
}
