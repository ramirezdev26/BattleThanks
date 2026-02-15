import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
// @ts-ignore
import * as Paho from 'paho-mqtt';

@Injectable({
  providedIn: 'root'
})
export class MqttService {
  private client?: any;
  private isConnected = false;
  private isConnecting = false;
  public chatMessageReceived$ = new Subject<any>();

  connect(roomId: string): void {
    // ✅ Evitar múltiples conexiones
    if (this.isConnected || this.isConnecting) {
      console.log('⚠️ MQTT ya está conectado o conectando. Ignorando...');
      return;
    }

    this.isConnecting = true;
    const clientId = 'battletanks_' + Math.random().toString(16).substr(2, 8);

    this.client = new Paho.Client('localhost', 8083, '/mqtt', clientId);

    this.client.onMessageArrived = (message: any) => {
      const payload = JSON.parse(message.payloadString);
      console.log('📥 MQTT: Chat recibido', payload);
      this.chatMessageReceived$.next(payload);
    };

    this.client.onConnectionLost = (response: any) => {
      console.error('❌ MQTT desconectado:', response.errorMessage);
      this.isConnected = false;
      this.isConnecting = false;
    };

    this.client.connect({
      onSuccess: () => {
        console.log('✅ MQTT conectado');
        this.isConnected = true;
        this.isConnecting = false;
        this.client?.subscribe(`battletanks/${roomId}/chat`);
        console.log('📡 Suscrito a: battletanks/' + roomId + '/chat');
      },
      onFailure: (error: any) => {
        console.error('❌ Error conectando MQTT:', error);
        this.isConnected = false;
        this.isConnecting = false;
      },
      useSSL: false
    });
  }

  disconnect(): void {
    if (this.client && this.isConnected) {
      this.client.disconnect();
      console.log('🔌 MQTT desconectado');
      this.isConnected = false;
      this.isConnecting = false;
    }
  }
}


