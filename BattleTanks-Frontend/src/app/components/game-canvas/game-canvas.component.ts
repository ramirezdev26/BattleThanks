import { Component, ViewChild, ElementRef, AfterViewInit, signal, effect, HostListener, inject } from '@angular/core';
import { GameService } from '../../services/game.service';
import { GameStore } from '../../stores/game.store';
import { PlayerStore } from '../../stores/player.store';
import { MapStore } from '../../stores/map.store';
import { MapRendererService } from '../../services/map-renderer.service';
import { PlayerPanelComponent } from '../player-panel/player-panel.component';
import level1Data from '../../../assets/maps/level1.json';

@Component({
  selector: 'app-game-canvas',
  standalone: true,
  imports: [PlayerPanelComponent],
  template: `
    <div class="game-container">
      <app-player-panel></app-player-panel>
      <canvas #gameCanvas width="800" height="600"></canvas>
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
  `]
})
export class GameCanvasComponent implements AfterViewInit {
  @ViewChild('gameCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx?: CanvasRenderingContext2D;
  private gameService = inject(GameService);
  private gameStore = inject(GameStore);
  private playerStore = inject(PlayerStore);
  private mapStore = inject(MapStore);
  private mapRenderer = inject(MapRendererService);

  myPosition = signal({ x: 400, y: 300 });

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
    x: false
  };

  constructor() {
    effect(() => {
      const players = this.gameStore.players();
      this.drawCanvas();
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;

    // Load map from imported JSON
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

      // Simulate score increase on 'p' key
      if (key === 'p') {
        this.playerStore.aumentarPuntuacion(10);
      }

      // Destroy block on 'x' key
      if (key === 'x') {
        const pos = this.myPosition();
        const tileX = Math.floor(pos.x / 32);
        const tileY = Math.floor(pos.y / 32);
        this.mapStore.destruirBloque(tileX, tileY);
        this.drawCanvas();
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
    const pos = this.myPosition();
    let newX = pos.x;
    let newY = pos.y;
    let moved = false;

    if (this.keys.w || this.keys.ArrowUp) {
      newY -= 5;
      moved = true;
    }
    if (this.keys.s || this.keys.ArrowDown) {
      newY += 5;
      moved = true;
    }
    if (this.keys.a || this.keys.ArrowLeft) {
      newX -= 5;
      moved = true;
    }
    if (this.keys.d || this.keys.ArrowRight) {
      newX += 5;
      moved = true;
    }

    newX = Math.max(20, Math.min(780, newX));
    newY = Math.max(20, Math.min(580, newY));

    if (moved) {
      this.myPosition.set({ x: newX, y: newY });
      this.gameService.sendMove(newX, newY);
      this.drawCanvas();
    }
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
    const myPos = this.myPosition();
    const myId = this.gameService.getCurrentPlayerId();

    players.forEach(player => {
      const x = player.x ?? myPos.x;
      const y = player.y ?? myPos.y;

      const isMe = myId && player.id === myId;

      ctx.fillStyle = isMe ? '#4CAF50' : '#f44336';

      ctx.fillRect(x - 20, y - 20, 40, 40);

      ctx.fillStyle = '#000';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(player.name, x, y - 30);
    });

    if (players.length === 0) {
      ctx.fillStyle = '#4CAF50';
      ctx.fillRect(myPos.x - 20, myPos.y - 20, 40, 40);
      ctx.fillStyle = '#000';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('You', myPos.x, myPos.y - 30);
    }
  }
}
