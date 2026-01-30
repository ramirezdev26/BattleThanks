import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { inject } from '@angular/core';
import { MapStore } from './map.store';

type TankState = {
  posicion: { x: number; y: number };
  direccion: 'arriba' | 'abajo' | 'izquierda' | 'derecha';
  vida: number;
  estado: 'activo' | 'destruido';
};

export const TankStore = signalStore(
  { providedIn: 'root' },
  withState<TankState>({
    posicion: { x: 400, y: 300 },
    direccion: 'arriba',
    vida: 100,
    estado: 'activo'
  }),
  withMethods((store) => {
    const mapStore = inject(MapStore);

    return {
      mover(dx: number, dy: number): void {
        const nuevaX = store.posicion().x + dx;
        const nuevaY = store.posicion().y + dy;

        // Validar colisión con muros (tiles 32x32)
        const tileX = Math.floor(nuevaX / 32);
        const tileY = Math.floor(nuevaY / 32);
        const tipoBloque = mapStore.obtenerTipoBloque(tileX, tileY);

        // Solo mover si no hay muro (tipo 1 o 2)
        if (tipoBloque !== 1 && tipoBloque !== 2) {
          patchState(store, { posicion: { x: nuevaX, y: nuevaY } });
        }
      },
      rotar(direccion: 'arriba' | 'abajo' | 'izquierda' | 'derecha'): void {
        patchState(store, { direccion });
      },
      recibirDano(cantidad: number): void {
        const nuevaVida = Math.max(0, store.vida() - cantidad);
        const nuevoEstado = nuevaVida === 0 ? 'destruido' : 'activo';
        patchState(store, { vida: nuevaVida, estado: nuevoEstado });
      }
    };
  })
);
