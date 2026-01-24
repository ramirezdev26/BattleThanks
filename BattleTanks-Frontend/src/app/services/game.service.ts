import { Injectable, signal, inject } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Subscription } from 'rxjs';
import { GameStore } from '../stores/game.store';

export interface Player {
  playerId: string;
  playerName: string;
  x?: number;
  y?: number;
}

export interface ChatMessage {
  playerId: string;
  playerName: string;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private gameStore = inject(GameStore);

  connectionStatus = signal<'connected' | 'disconnected'>('disconnected');
  messages = signal<ChatMessage[]>([]);

  private ws$?: WebSocketSubject<any>;
  private subscription?: Subscription;
  private currentPlayerId?: string;

  connect(playerName: string): void {
    if (this.ws$) {
      console.log('WebSocket ya está conectado');
      return;
    }

    console.log('Conectando a WebSocket:', 'ws://localhost:5194/ws/game');
    console.log('Nombre del jugador:', playerName);

    this.ws$ = webSocket({
      url: 'ws://localhost:5194/ws/game',
      openObserver: {
        next: () => {
          console.log('✅ WebSocket conectado exitosamente');
          this.connectionStatus.set('connected');

          const joinMessage = {
            type: 'join',
            playerName: playerName
          };
          console.log('📤 Enviando mensaje join:', joinMessage);
          this.ws$?.next(joinMessage);
        }
      },
      closeObserver: {
        next: () => {
          console.log('❌ WebSocket desconectado');
          this.connectionStatus.set('disconnected');

          const players = this.gameStore.players();
          players.forEach(p => this.gameStore.removePlayer(p.id));

          this.ws$ = undefined;
          this.subscription = undefined;
        }
      }
    });

    this.subscription = this.ws$.subscribe({
      next: (msg) => {
        console.log('📥 Mensaje recibido:', msg);
        this.handleMessage(msg);
      },
      error: (err) => {
        console.error('❌ WebSocket error:', err);
        this.connectionStatus.set('disconnected');
        this.ws$ = undefined;
        this.subscription = undefined;
      },
      complete: () => {
        console.log('🔚 WebSocket completado');
      }
    });
  }

  private handleMessage(msg: any): void {
    console.log('Mensaje recibido del servidor:', msg);

    switch (msg.type) {
      case 'player-joined':
        this.currentPlayerId = msg.playerId;

        const currentPlayers = this.gameStore.players();
        currentPlayers.forEach(p => this.gameStore.removePlayer(p.id));

        if (msg.players && Array.isArray(msg.players)) {
          msg.players.forEach((player: any) => {
            this.gameStore.addPlayer({
              id: player.playerId,
              name: player.playerName,
              x: player.x || 400,
              y: player.y || 300,
              health: 100,
              isActive: true
            });
          });
        }
        break;

      case 'player-moved':
        this.gameStore.updatePlayerPosition(msg.playerId, msg.x, msg.y);
        break;

      case 'chat-message':
        this.messages.update(msgs => [
          ...msgs,
          {
            playerId: msg.playerId,
            playerName: msg.playerName,
            message: msg.message
          }
        ]);
        break;

      case 'player-left':
        this.gameStore.removePlayer(msg.playerId);
        break;
    }
  }

  sendMove(x: number, y: number): void {
    if (this.ws$) {
      this.ws$.next({ type: 'move', x, y });
    }
  }

  sendChatMessage(message: string): void {
    if (this.ws$) {
      this.ws$.next({ type: 'chat', message });
    }
  }

  disconnect(): void {
    console.log('🔌 Desconectando WebSocket...');
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = undefined;
    }
    if (this.ws$) {
      this.ws$.complete();
      this.ws$ = undefined;
    }
    this.connectionStatus.set('disconnected');
  }


  getCurrentPlayerId(): string | undefined {
    return this.currentPlayerId;
  }
}
