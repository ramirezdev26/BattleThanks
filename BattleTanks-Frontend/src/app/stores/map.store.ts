import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';

type MapState = {
  mapa: number[][];
  bloquesDestruidos: Array<{ x: number; y: number }>;
};

export const MapStore = signalStore(
  { providedIn: 'root' },
  withState<MapState>({
    mapa: [],
    bloquesDestruidos: []
  }),
  withMethods((store) => ({
    cargarMapa(data: number[][]): void {
      patchState(store, { mapa: data, bloquesDestruidos: [] });
    },
    destruirBloque(x: number, y: number): void {
      const mapa = store.mapa();
      if (mapa[y] && mapa[y][x] === 2) {
        const nuevoMapa = mapa.map((row, rowIndex) =>
          rowIndex === y
            ? row.map((cell, colIndex) => (colIndex === x ? 0 : cell))
            : [...row]
        );
        patchState(store, {
          mapa: nuevoMapa,
          bloquesDestruidos: [...store.bloquesDestruidos(), { x, y }]
        });
      }
    },
    obtenerTipoBloque(x: number, y: number): number {
      const mapa = store.mapa();
      if (mapa[y] && mapa[y][x] !== undefined) {
        return mapa[y][x];
      }
      return -1;
    }
  }))
);
