import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameService } from '../../services/game.service';
import { MqttService } from '../../services/mqtt.service';
import { GameStore } from '../../stores/game.store';
import { AuthService } from '../../services/auth.service';
import { RoomService } from '../../services/room.service';
import { Room } from '../../models/room.model';

@Component({
  selector: 'app-waiting-room',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './waiting-room.component.html',
  styleUrl: './waiting-room.component.scss'
})
export class WaitingRoomComponent implements OnInit, OnDestroy {
  gameService = inject(GameService);
  mqttService = inject(MqttService); // ✅ Agregar MQTT Service
  authService = inject(AuthService);
  roomService = inject(RoomService);
  router = inject(Router);

  // GameStore se inyecta de manera especial
  readonly gameStore = inject(GameStore);

  // ✅ Signal para mensajes de chat (vía MQTT)
  messages = signal<any[]>([]);

  // Estado
  authMode: 'login' | 'register' = 'login';
  showCreateRoomForm = false;
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  rooms = signal<Room[]>([]);
  selectedRoom = signal<Room | null>(null);

  // Formularios
  loginForm = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(3)]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)])
  });

  registerForm = new FormGroup({
    username: new FormControl('', [Validators.required, Validators.minLength(3)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)])
  });

  createRoomForm = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.minLength(3)]),
    mapName: new FormControl(''),
    maxPlayers: new FormControl(4, [Validators.required])
  });

  chatMessageControl = new FormControl('', Validators.required);

  ngOnInit(): void {
    // Si ya está autenticado, cargar salas
    if (this.authService.isAuthenticated()) {
      this.loadRooms();
    }

    // ✅ Conectar a MQTT broker
    this.mqttService.connect('room1');
    console.log('🔌 Conectando a MQTT desde waiting-room...');

    // ✅ Suscribirse a mensajes de chat vía MQTT
    this.mqttService.chatMessageReceived$.subscribe(chat => {
      console.log('💬 Chat recibido en waiting-room:', chat);
      console.log('📝 Estructura del chat:', {
        PlayerName: chat.PlayerName,
        playerName: chat.playerName,
        Message: chat.Message,
        message: chat.message,
        fullObject: JSON.stringify(chat)
      });

      // ✅ Mapear propiedades desde PascalCase (C#) a lo que espera el template
      const newMessage = {
        playerName: chat.PlayerName || chat.playerName || 'Unknown',
        message: chat.Message || chat.message || 'Empty message'
      };

      console.log('📨 Mensaje a agregar:', newMessage);
      this.messages.update(msgs => [...msgs, newMessage]);
      console.log('📋 Mensajes actuales:', this.messages());
    });
  }

  /**
   * Login de usuario
   */
  onLogin(): void {
    if (this.loginForm.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { username, password } = this.loginForm.value;

    this.authService.login({ username: username!, password: password! }).subscribe({
      next: () => {
        this.loading.set(false);
        this.loadRooms();
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      }
    });
  }

  /**
   * Registro de usuario
   */
  onRegister(): void {
    if (this.registerForm.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const { username, email, password } = this.registerForm.value;

    this.authService.register({
      username: username!,
      email: email!,
      password: password!
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.successMessage.set('Registration successful! Please login.');
        this.registerForm.reset();
        this.authMode = 'login';

        // Limpiar mensaje después de 3 segundos
        setTimeout(() => this.successMessage.set(null), 3000);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      }
    });
  }

  /**
   * Logout
   */
  onLogout(): void {
    this.authService.logout();
    this.rooms.set([]);
    this.selectedRoom.set(null);
    this.gameService.disconnect();
  }

  /**
   * Cargar lista de salas
   */
  loadRooms(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.roomService.getRooms().subscribe({
      next: (rooms) => {
        this.rooms.set(rooms);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      }
    });
  }

  /**
   * Crear nueva sala
   */
  onCreateRoom(): void {
    if (this.createRoomForm.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { name, mapName, maxPlayers } = this.createRoomForm.value;

    this.roomService.createRoom({
      name: name!,
      mapName: mapName || undefined,
      maxPlayers: maxPlayers!
    }).subscribe({
      next: (room) => {
        this.loading.set(false);
        this.selectedRoom.set(room);
        this.showCreateRoomForm = false;
        this.createRoomForm.reset({ maxPlayers: 4 });

        // Conectar al WebSocket con el nombre del usuario
        const username = this.authService.currentUser()?.username || 'Player';
        this.gameService.connect(username);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      }
    });
  }

  /**
   * Unirse a una sala existente
   */
  onJoinRoom(roomId: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.roomService.joinRoom(roomId).subscribe({
      next: (room) => {
        this.loading.set(false);
        this.selectedRoom.set(room);

        // Conectar al WebSocket con el nombre del usuario
        const username = this.authService.currentUser()?.username || 'Player';
        this.gameService.connect(username);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      }
    });
  }

  /**
   * Salir de la sala
   */
  onLeaveRoom(): void {
    this.gameService.disconnect();
    this.selectedRoom.set(null);
    this.loadRooms();
  }

  /**
   * Enviar mensaje de chat
   */
  onSendMessage(): void {
    if (this.chatMessageControl.valid && this.chatMessageControl.value) {
      this.gameService.sendChatMessage(this.chatMessageControl.value);
      this.chatMessageControl.reset();
    }
  }

  /**
   * Iniciar juego
   */
  onStartGame(): void {
    this.router.navigate(['/game']);
  }

  /**
   * Cleanup al destruir componente
   */
  ngOnDestroy(): void {
    // No desconectar MQTT aquí porque el juego lo necesita
    console.log('🔌 Componente waiting-room destruido (MQTT permanece conectado)');
  }
}
