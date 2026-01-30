export interface Tank {
  x: number;
  y: number;
  direccion: 'arriba' | 'abajo' | 'izquierda' | 'derecha';
  vida: number;
  estado: 'activo' | 'destruido';
}
