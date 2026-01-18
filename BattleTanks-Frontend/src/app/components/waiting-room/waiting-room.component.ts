import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {ReactiveFormsModule, FormControl, Validators, FormsModule} from '@angular/forms';
import { Router } from '@angular/router';
import { GameService } from '../../services/game.service';
import { GameStore } from '../../stores/game.store';

@Component({
  selector: 'app-waiting-room',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './waiting-room.component.html',
  styleUrl: './waiting-room.component.scss'
})
export class WaitingRoomComponent {
  gameService = inject(GameService);
  gameStore = inject(GameStore);
  router = inject(Router);

  playerNameControl = new FormControl('', [Validators.required, Validators.minLength(3)]);
  chatMessageControl = new FormControl('', Validators.required);

  onJoin(): void {
    if (this.playerNameControl.valid && this.playerNameControl.value) {
      this.gameService.connect(this.playerNameControl.value);
    }
  }

  onSendMessage(): void {
    if (this.chatMessageControl.valid && this.chatMessageControl.value) {
      this.gameService.sendChatMessage(this.chatMessageControl.value);
      this.chatMessageControl.reset();
    }
  }

  onStartGame(): void {
    this.router.navigate(['/game']);
  }

  onDisconnect(): void {
    this.gameService.disconnect();
  }
}
