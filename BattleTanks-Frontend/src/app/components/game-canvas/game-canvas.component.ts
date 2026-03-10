import { Component, ViewChild, ElementRef, AfterViewInit, signal, effect, HostListener, inject, OnDestroy } from '@angular/core';
import { GameService } from '../../services/game.service';
import { MqttService } from '../../services/mqtt.service';
import { GameStore } from '../../stores/game.store';
import { PlayerStore } from '../../stores/player.store';
import { MapStore } from '../../stores/map.store';
import { TankStore } from '../../stores/tank.store';
import { MapRendererService } from '../../services/map-renderer.service';
import { PlayerPanelComponent } from '../player-panel/player-panel.component';
import { Bullet } from '../../models/bullet.model';
import level1Data from '../../../assets/maps/level1.json';

@Component({
  selector: 'app-game-canvas',
  standalone: true,
  imports: [PlayerPanelComponent],
  template: `
    <div class="game-container">
      <app-player-panel></app-player-panel>
      <canvas #gameCanvas width="800" height="600"></canvas>

      <!-- Benchmarking Stats -->
      <div class="benchmark-stats">
        <h4>📊 Network Stats</h4>
        <p>Latency: <strong>{{ gameService.latency() }}ms</strong></p>
        <p>Sent: <strong>{{ gameService.messagesSent() }}</strong></p>
        <p>Received: <strong>{{ gameService.messagesReceived() }}</strong></p>
        <button (click)="measureLatency()" class="btn-ping">Measure Latency</button>
        <button (click)="resetStats()" class="btn-reset">Reset Stats</button>
      </div>
    </div>
  `,
  styles: [`
    .game-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin: 20px auto;
      max-width: 800px;
    }

    canvas {
      border: 2px solid #333;
      display: block;
      background: #f0f0f0;
    }

    .benchmark-stats {
      margin-top: 20px;
      padding: 15px;
      background: #f9f9f9;
      border: 1px solid #ddd;
      border-radius: 5px;
      width: 100%;
      max-width: 800px;
    }

    .benchmark-stats h4 {
      margin: 0 0 10px 0;
      color: #333;
    }

    .benchmark-stats p {
      margin: 5px 0;
      color: #666;
    }

    .benchmark-stats strong {
      color: #4CAF50;
    }

    .btn-ping, .btn-reset {
      margin: 10px 5px 0 0;
      padding: 8px 15px;
      background: #4CAF50;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }

    .btn-reset {
      background: #ff9800;
    }

    .btn-ping:hover {
      background: #45a049;
    }

    .btn-reset:hover {
      background: #e68900;
    }
  `]
})
export class GameCanvasComponent implements AfterViewInit, OnDestroy {
  @ViewChild('gameCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx?: CanvasRenderingContext2D;
  gameService = inject(GameService); // Público para acceso desde template
  private mqttService = inject(MqttService); // ✅ MQTT Service
  private gameStore = inject(GameStore);
  private playerStore = inject(PlayerStore);
  private mapStore = inject(MapStore);
  private tankStore = inject(TankStore);
  private mapRenderer = inject(MapRendererService);

  myPosition = signal({ x: 400, y: 300 });
  bullets = signal<Bullet[]>([]);

  private keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    ArrowUp: false,
    ArrowLeft: false,
    ArrowDown: false,
    ArrowRight: false,
    p: false,
    x: false,
    ' ': false
  };

  constructor() {
    // ✅ Conectar MQTT para chat
    this.mqttService.connect('room1');

    // ✅ Suscribirse a mensajes de chat vía MQTT
    this.mqttService.chatMessageReceived$.subscribe(chat => {
      console.log('💬 Chat vía MQTT:', chat);
      // Aquí puedes agregar lógica para mostrar el mensaje en la UI
      // Por ejemplo, agregarlo a un array de mensajes de chat
    });

    effect(() => {
      this.gameStore.players(); // Observar cambios en players
      this.drawCanvas();
    });

    // Sincronizar disparos de otros jugadores
    effect(() => {
      const bulletEvent = this.gameService.bulletFired();
      if (bulletEvent && bulletEvent.playerId !== this.gameService.getCurrentPlayerId()) {
        const newBullet: Bullet = {
          x: bulletEvent.x,
          y: bulletEvent.y,
          direccion: bulletEvent.direction as any,
          activa: true
        };
        this.bullets.update(bullets => [...bullets, newBullet]);
      }
    });

    // Sincronizar destrucción de obstáculos
    effect(() => {
      const destroyEvent = this.gameService.obstacleDestroyed();
      if (destroyEvent) {
        this.mapStore.destruirBloque(destroyEvent.tileX, destroyEvent.tileY);
        this.drawCanvas();
      }
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;

    this.mapStore.cargarMapa(level1Data.map);

    this.drawCanvas();
    this.startGameLoop();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const key = event.key;
    if (key in this.keys) {
      this.keys[key as keyof typeof this.keys] = true;
      event.preventDefault();

      if (key === 'p') {
        this.playerStore.aumentarPuntuacion(10);
      }

      if (key === 'x') {
        const pos = this.tankStore.posicion();
        const tileX = Math.floor(pos.x / 32);
        const tileY = Math.floor(pos.y / 32);
        this.mapStore.destruirBloque(tileX, tileY);
        this.drawCanvas();
      }

      if (key === ' ') {
        const pos = this.tankStore.posicion();
        const dir = this.tankStore.direccion();
        const newBullet: Bullet = {
          x: pos.x,
          y: pos.y,
          direccion: dir,
          activa: true
        };
        this.bullets.update(bullets => [...bullets, newBullet]);

        // Sincronizar disparo con el servidor
        this.gameService.sendShoot(pos.x, pos.y, dir);
      }
    }
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    const key = event.key;
    if (key in this.keys) {
      this.keys[key as keyof typeof this.keys] = false;
      event.preventDefault();
    }
  }

  private startGameLoop(): void {
    const gameLoop = () => {
      this.updatePosition();
      requestAnimationFrame(gameLoop);
    };
    requestAnimationFrame(gameLoop);
  }

  private updatePosition(): void {
    const speed = 5;
    let moved = false;
    let newDirection: 'arriba' | 'abajo' | 'izquierda' | 'derecha' | null = null;

    if (this.keys.w || this.keys.ArrowUp) {
      this.tankStore.mover(0, -speed);
      newDirection = 'arriba';
      moved = true;
    }
    if (this.keys.s || this.keys.ArrowDown) {
      this.tankStore.mover(0, speed);
      newDirection = 'abajo';
      moved = true;
    }
    if (this.keys.a || this.keys.ArrowLeft) {
      this.tankStore.mover(-speed, 0);
      newDirection = 'izquierda';
      moved = true;
    }
    if (this.keys.d || this.keys.ArrowRight) {
      this.tankStore.mover(speed, 0);
      newDirection = 'derecha';
      moved = true;
    }

    if (newDirection) {
      this.tankStore.rotar(newDirection);
    }

    if (moved) {
      const pos = this.tankStore.posicion();
      const dir = this.tankStore.direccion();
      this.myPosition.set({ x: pos.x, y: pos.y });
      this.gameService.sendMove(pos.x, pos.y, dir);
      this.drawCanvas();
    }

    this.updateBullets();
  }

  private updateBullets(): void {
    const bulletSpeed = 8;
    const updatedBullets = this.bullets().map(bullet => {
      if (!bullet.activa) return bullet;

      let newX = bullet.x;
      let newY = bullet.y;

      switch (bullet.direccion) {
        case 'arriba':
          newY -= bulletSpeed;
          break;
        case 'abajo':
          newY += bulletSpeed;
          break;
        case 'izquierda':
          newX -= bulletSpeed;
          break;
        case 'derecha':
          newX += bulletSpeed;
          break;
      }

      const tileX = Math.floor(newX / 32);
      const tileY = Math.floor(newY / 32);
      const tipoBloque = this.mapStore.obtenerTipoBloque(tileX, tileY);

      if (tipoBloque === 2) {
        this.mapStore.destruirBloque(tileX, tileY);
        this.gameService.sendDestroyObstacle(tileX, tileY); // Sincronizar con servidor
        return { ...bullet, activa: false };
      } else if (tipoBloque === 1) {
        return { ...bullet, activa: false };
      }

      if (newX < 0 || newX > 800 || newY < 0 || newY > 600) {
        return { ...bullet, activa: false };
      }

      return { ...bullet, x: newX, y: newY };
    }).filter(bullet => bullet.activa);

    this.bullets.set(updatedBullets);
  }

  private drawCanvas(): void {
    if (!this.ctx) return;

    const ctx = this.ctx;
    const canvas = this.canvasRef.nativeElement;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw map first
    const mapa = this.mapStore.mapa();
    if (mapa.length > 0) {
      this.mapRenderer.drawMap(ctx, mapa);
    }

    const players = this.gameStore.players();
    const tankPos = this.tankStore.posicion();
    const tankDir = this.tankStore.direccion();
    const myId = this.gameService.getCurrentPlayerId();

    // Dibujar mi tanque
    this.drawTank(ctx, tankPos.x, tankPos.y, tankDir, true);

    // Dibujar otros jugadores
    players.forEach(player => {
      if (myId && player.id === myId) return;

      const x = player.x ?? tankPos.x;
      const y = player.y ?? tankPos.y;
      const dir = player.direction || 'arriba';

      // Usar drawTank para dibujar con arma
      this.drawTank(ctx, x, y, dir, false);

      // Nombre del jugador
      ctx.fillStyle = '#000';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, x, y - 30);
    });

    // Dibujar balas
    this.bullets().forEach(bullet => {
      if (bullet.activa) {
        ctx.fillStyle = '#FFEB3B'; // Yellow
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  private drawTank(ctx: CanvasRenderingContext2D, x: number, y: number, direccion: string, isMe: boolean): void {
    ctx.fillStyle = isMe ? '#4CAF50' : '#f44336';
    ctx.fillRect(x - 20, y - 20, 40, 40);

    ctx.fillStyle = '#333';
    switch (direccion) {
      case 'arriba':
        ctx.fillRect(x - 4, y - 30, 8, 15);
        break;
      case 'abajo':
        ctx.fillRect(x - 4, y + 15, 8, 15);
        break;
      case 'izquierda':
        ctx.fillRect(x - 30, y - 4, 15, 8);
        break;
      case 'derecha':
        ctx.fillRect(x + 15, y - 4, 15, 8);
        break;
    }

    if (isMe) {
      ctx.fillStyle = '#000';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('You', x, y - 35);
    }
  }

  measureLatency(): void {
    this.gameService.measureLatency();
  }

  resetStats(): void {
    this.gameService.resetStats();
  }

  ngOnDestroy(): void {
    // ✅ Desconectar MQTT al destruir componente
    this.mqttService.disconnect();
  }
}
