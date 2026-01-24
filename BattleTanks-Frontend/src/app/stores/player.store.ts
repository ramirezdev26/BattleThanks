import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';

type PlayerState = {
  vida: number;
  puntuacion: number;
  municiones: number;
  nombre: string;
  estado: 'Vivo' | 'Herido' | 'Muerto';
};

export const PlayerStore = signalStore(
  { providedIn: 'root' },
  withState<PlayerState>({
    vida: 100,
    puntuacion: 0,
    municiones: 50,
    nombre: 'Player1',
    estado: 'Vivo'
  }),
  withMethods((store) => ({
    aumentarPuntuacion(puntos: number): void {
      patchState(store, { puntuacion: store.puntuacion() + puntos });
    },
    reducirVida(dano: number): void {
      const nuevaVida = Math.max(0, store.vida() - dano);
      let nuevoEstado: 'Vivo' | 'Herido' | 'Muerto' = 'Vivo';

      if (nuevaVida === 0) {
        nuevoEstado = 'Muerto';
      } else if (nuevaVida < 50) {
        nuevoEstado = 'Herido';
      }

      patchState(store, { vida: nuevaVida, estado: nuevoEstado });
    },
    dispararMunicion(): void {
      if (store.municiones() > 0) {
        patchState(store, { municiones: store.municiones() - 1 });
      }
    }
  }))
);
