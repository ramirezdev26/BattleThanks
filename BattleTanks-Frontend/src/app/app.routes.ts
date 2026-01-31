import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/waiting-room',
    pathMatch: 'full'
  },
  {
    path: 'waiting-room',
    loadComponent: () => import('./components/waiting-room/waiting-room.component').then(m => m.WaitingRoomComponent)
  },
  {
    path: 'game',
    loadComponent: () => import('./components/game-canvas/game-canvas.component').then(m => m.GameCanvasComponent),
    canActivate: [authGuard]
  }
];
