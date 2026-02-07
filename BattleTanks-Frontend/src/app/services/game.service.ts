import { Injectable, signal, inject } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { GameStore } from '../stores/game.store';

export interface Player {
  playerId: string;
  playerName: string;
  x?: number;
  y?: number;
  direction?: string;
}

export interface ChatMessage {
  playerId: string;
  playerName: string;
  message: string;
}

export interface BulletEvent {
  playerId: string;
  x: number;
  y: number;
  direction: string;
}

export interface ObstacleEvent {
  tileX: number;
  tileY: number;
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private gameStore = inject(GameStore);

  connectionStatus = signal<'connected' | 'disconnected'>('disconnected');
  messages = signal<ChatMessage[]>([]);
  bulletFired = signal<BulletEvent | null>(null);
  obstacleDestroyed = signal<ObstacleEvent | null>(null);

  private connection?: signalR.HubConnection;
  private currentPlayerId?: string;

  connect(playerName: string): void {
    if (this.connection) {
      console.log('SignalR ya está conectado');
      return;
    }

    console.log('Conectando a SignalR Hub:', 'http://localhost:5194/hubs/game');
    console.log('Nombre del jugador:', playerName);

    // Crear conexión SignalR
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5194/hubs/game')
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Registrar manejadores de eventos del servidor
    this.connection.on('PlayerJoined', (data: any) => {
      console.log('📥 PlayerJoined:', data);
      this.handlePlayerJoined(data);
    });

    this.connection.on('PlayerMoved', (data: any) => {
      console.log('📥 PlayerMoved:', data);
      this.handlePlayerMoved(data);
    });

    this.connection.on('ChatMessage', (data: any) => {
      console.log('📥 ChatMessage:', data);
      this.handleChatMessage(data);
    });

    this.connection.on('BulletFired', (data: any) => {
      console.log('📥 BulletFired:', data);
      this.handleBulletFired(data);
    });

    this.connection.on('ObstacleDestroyed', (data: any) => {
      console.log('📥 ObstacleDestroyed:', data);
      this.handleObstacleDestroyed(data);
    });

    this.connection.on('PlayerLeft', (data: any) => {
      console.log('📥 PlayerLeft:', data);
      this.handlePlayerLeft(data);
    });

    // Iniciar conexión
    this.connection.start()
      .then(() => {
        console.log('✅ SignalR conectado exitosamente');
        console.log('ConnectionId:', this.connection?.connectionId);
        this.connectionStatus.set('connected');

        // Invocar método JoinGame
        return this.connection?.invoke('JoinGame', playerName);
      })
      .then(() => {
        console.log('📤 JoinGame invocado con nombre:', playerName);
      })
      .catch((err) => {
        console.error('❌ Error al conectar SignalR:', err);
        this.connectionStatus.set('disconnected');
      });
  }

  private handlePlayerJoined(data: any): void {
    this.currentPlayerId = data.playerId;

    // Limpiar jugadores existentes
    const currentPlayers = this.gameStore.players();
    currentPlayers.forEach(p => this.gameStore.removePlayer(p.id));

    // Añadir todos los jugadores
    if (data.players && Array.isArray(data.players)) {
      data.players.forEach((player: any) => {
        this.gameStore.addPlayer({
          id: player.playerId,
          name: player.playerName,
          x: player.x || 400,
          y: player.y || 300,
          direction: player.direction || 'arriba',
          health: 100,
          isActive: true
        });
      });
    }
  }

  private handlePlayerMoved(data: any): void {
    this.gameStore.updatePlayerPosition(data.playerId, data.x, data.y, data.direction);
  }

  private handleChatMessage(data: any): void {
    this.messages.update(msgs => [
      ...msgs,
      {
        playerId: data.playerId,
        playerName: data.playerName,
        message: data.message
      }
    ]);
  }

  private handleBulletFired(data: any): void {
    this.bulletFired.set({
      playerId: data.playerId,
      x: data.x,
      y: data.y,
      direction: data.direction
    });
  }

  private handleObstacleDestroyed(data: any): void {
    this.obstacleDestroyed.set({
      tileX: data.tileX,
      tileY: data.tileY
    });
  }

  private handlePlayerLeft(data: any): void {
    this.gameStore.removePlayer(data.playerId);
  }

  sendMove(x: number, y: number, direction: string): void {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      this.connection.invoke('SendMove', x, y, direction)
        .catch(err => console.error('Error al enviar movimiento:', err));
    }
  }

  sendChatMessage(message: string): void {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      this.connection.invoke('SendChatMessage', message)
        .catch(err => console.error('Error al enviar chat:', err));
    }
  }

  sendShoot(x: number, y: number, direction: string): void {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      this.connection.invoke('SendShoot', x, y, direction)
        .catch(err => console.error('Error al enviar disparo:', err));
    }
  }

  sendDestroyObstacle(tileX: number, tileY: number): void {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      this.connection.invoke('DestroyObstacle', tileX, tileY)
        .catch(err => console.error('Error al enviar destrucción:', err));
    }
  }

  disconnect(): void {
    console.log('🔌 Desconectando SignalR...');
    if (this.connection) {
      this.connection.stop()
        .then(() => {
          console.log('SignalR desconectado');
          this.connectionStatus.set('disconnected');
          this.connection = undefined;
        })
        .catch(err => console.error('Error al desconectar:', err));
    }
  }


  getCurrentPlayerId(): string | undefined {
    return this.currentPlayerId;
  }
}
