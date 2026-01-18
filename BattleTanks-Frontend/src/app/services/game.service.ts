import { Injectable, signal } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Subscription } from 'rxjs';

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
  connectionStatus = signal<'connected' | 'disconnected'>('disconnected');
  players = signal<Player[]>([]);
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
          this.players.set([]);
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
        this.players.set(msg.players || []);
        break;

      case 'player-moved':
        this.players.update(players =>
          players.map(p =>
            p.playerId === msg.playerId ? { ...p, x: msg.x, y: msg.y } : p
          )
        );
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
        this.players.update(players =>
          players.filter(p => p.playerId !== msg.playerId)
        );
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
