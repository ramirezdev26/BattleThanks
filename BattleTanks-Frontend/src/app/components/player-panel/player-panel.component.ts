import { Component, inject } from '@angular/core';
import { PlayerStore } from '../../stores/player.store';

@Component({
  selector: 'app-player-panel',
  standalone: true,
  template: `
    <div class="player-panel">
      <div class="info-item">
        <span class="label">Jugador:</span>
        <span class="value">{{ playerStore.nombre() }}</span>
      </div>
      <div class="info-item">
        <span class="label">Vida:</span>
        <span class="value">{{ playerStore.vida() }}</span>
      </div>
      <div class="info-item">
        <span class="label">Puntuación:</span>
        <span class="value">{{ playerStore.puntuacion() }}</span>
      </div>
      <div class="info-item">
        <span class="label">Municiones:</span>
        <span class="value">{{ playerStore.municiones() }}</span>
      </div>
      <div class="info-item">
        <span class="label">Estado:</span>
        @if (playerStore.estado() === 'Vivo') {
          <span class="status vivo">{{ playerStore.estado() }}</span>
        } @else if (playerStore.estado() === 'Herido') {
          <span class="status herido">{{ playerStore.estado() }}</span>
        } @else {
          <span class="status muerto">{{ playerStore.estado() }}</span>
        }
      </div>
    </div>
  `,
  styles: [`
    .player-panel {
      background: #333;
      color: white;
      padding: 15px;
      display: flex;
      gap: 20px;
      border-radius: 5px;
      margin-bottom: 10px;
    }
    .info-item {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .label {
      font-weight: bold;
    }
    .value {
      color: #ecf0f1;
    }
    .status {
      padding: 2px 8px;
      border-radius: 3px;
      font-weight: bold;
    }
    .vivo {
      background: #2ECC71;
      color: white;
    }
    .herido {
      background: #F1C40F;
      color: #333;
    }
    .muerto {
      background: #E74C3C;
      color: white;
    }
  `]
})
export class PlayerPanelComponent {
  playerStore = inject(PlayerStore);
}
