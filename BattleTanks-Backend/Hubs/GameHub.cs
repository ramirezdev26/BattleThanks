using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;
using BattleTanks_Backend.Services;
using BattleTanks_Backend.Models.GameEvents;
using System.Text.Json;

namespace BattleTanks_Backend.Hubs;

public class GameHub : Hub
{
    private static readonly ConcurrentDictionary<string, PlayerConnection> _connections = new();
    private readonly ILogger<GameHub> _logger;
    private readonly IMqttService _mqttService;

    public GameHub(ILogger<GameHub> logger, IMqttService mqttService)
    {
        _logger = logger;
        _mqttService = mqttService;
    }

    /// <summary>
    /// Método para unirse al juego
    /// </summary>
    public async Task JoinGame(string playerName)
    {
        var connectionId = Context.ConnectionId;
        _logger.LogInformation($"Jugador {playerName} se unió con ConnectionId: {connectionId}");

        // Guardar conexión
        var connection = new PlayerConnection
        {
            ConnectionId = connectionId,
            PlayerName = playerName,
            X = 400,
            Y = 300,
            Direction = "arriba"
        };
        _connections[connectionId] = connection;

        // Obtener lista de todos los jugadores
        var players = _connections.Values.Select(c => new
        {
            playerId = c.ConnectionId,
            playerName = c.PlayerName,
            x = c.X,
            y = c.Y,
            direction = c.Direction
        }).ToList();

        // Notificar a todos los clientes que un nuevo jugador se unió
        await Clients.All.SendAsync("PlayerJoined", new
        {
            playerId = connectionId,
            playerName = playerName,
            players = players
        });
    }

    /// <summary>
    /// Método para enviar movimiento del jugador
    /// </summary>
    public async Task SendMove(double x, double y, string direction)
    {
        var connectionId = Context.ConnectionId;

        // Actualizar posición del jugador en el servidor
        if (_connections.TryGetValue(connectionId, out var connection))
        {
            connection.X = x;
            connection.Y = y;
            connection.Direction = direction;
            _logger.LogInformation($"Jugador {connection.PlayerName} ({connectionId}) se movió a ({x}, {y}) dirección: {direction}");
        }

        // Broadcast a todos los clientes
        await Clients.All.SendAsync("PlayerMoved", new
        {
            playerId = connectionId,
            x = x,
            y = y,
            direction = direction
        });
    }

    /// <summary>
    /// Método para enviar mensaje de chat (SOLO MQTT)
    /// </summary>
    public async Task SendChatMessage(string message)
    {
        var connectionId = Context.ConnectionId;
        var playerName = _connections.TryGetValue(connectionId, out var connection)
            ? connection.PlayerName
            : "Unknown";

        _logger.LogInformation($"💬 Chat de {playerName}: {message}");

        // Publicar SOLO vía MQTT
        var chatEvent = new ChatEvent
        {
            PlayerId = connectionId,
            PlayerName = playerName,
            Message = message
        };
        await _mqttService.PublishAsync(
            "battletanks/room1/chat",
            JsonSerializer.Serialize(chatEvent)
        );

        _logger.LogInformation("📤 Chat enviado SOLO por MQTT (sin SignalR)");
    }

    /// <summary>
    /// Método para enviar disparo
    /// </summary>
    public async Task SendShoot(double x, double y, string direction)
    {
        var connectionId = Context.ConnectionId;
        _logger.LogInformation($"Jugador {connectionId} disparó desde ({x}, {y}) dirección: {direction}");

        // Broadcast a todos los clientes
        await Clients.All.SendAsync("BulletFired", new
        {
            playerId = connectionId,
            x = x,
            y = y,
            direction = direction
        });
    }

    /// <summary>
    /// Método para sincronizar destrucción de obstáculos
    /// </summary>
    public async Task DestroyObstacle(int tileX, int tileY)
    {
        var connectionId = Context.ConnectionId;
        _logger.LogInformation($"Jugador {connectionId} destruyó obstáculo en ({tileX}, {tileY})");

        // Broadcast a todos los clientes
        await Clients.All.SendAsync("ObstacleDestroyed", new
        {
            tileX = tileX,
            tileY = tileY
        });
    }

    /// <summary>
    /// Método para medir latencia (Ping/Pong)
    /// </summary>
    public async Task Ping()
    {
        await Clients.Caller.SendAsync("Pong");
    }

    /// <summary>
    /// Manejador cuando un cliente se desconecta
    /// </summary>
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var connectionId = Context.ConnectionId;

        if (_connections.TryRemove(connectionId, out var connection))
        {
            _logger.LogInformation($"Jugador {connection.PlayerName} se desconectó");

            // Notificar a todos que el jugador se fue
            await Clients.All.SendAsync("PlayerLeft", new
            {
                playerId = connectionId
            });
        }

        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Clase interna para almacenar información de conexión
    /// </summary>
    private class PlayerConnection
    {
        public string ConnectionId { get; set; } = string.Empty;
        public string PlayerName { get; set; } = string.Empty;
        public double X { get; set; }
        public double Y { get; set; }
        public string Direction { get; set; } = "arriba";
    }
}

