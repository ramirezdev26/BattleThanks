export interface Bullet {
  x: number;
  y: number;
  direccion: 'arriba' | 'abajo' | 'izquierda' | 'derecha';
  activa: boolean;
}
