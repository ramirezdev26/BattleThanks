import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { computed } from '@angular/core';
import { Player } from '../models/player.model';

type GameState = {
  players: Player[];
};

export const GameStore = signalStore(
  { providedIn: 'root' },
  withState<GameState>({
    players: []
  }),
  withComputed(({ players }) => ({
    activePlayers: computed(() => players().filter(p => p.isActive)),
    playerCount: computed(() => players().length)
  })),
  withMethods((store) => ({
    addPlayer(player: Player): void {
      const exists = store.players().some(p => p.id === player.id);
      if (!exists) {
        patchState(store, { players: [...store.players(), player] });
      }
    },
    removePlayer(playerId: string): void {
      patchState(store, {
        players: store.players().filter(p => p.id !== playerId)
      });
    },
    updatePlayerPosition(playerId: string, x: number, y: number, direction?: string): void {
      patchState(store, {
        players: store.players().map(p =>
          p.id === playerId ? { ...p, x, y, direction: direction || p.direction } : p
        )
      });
    }
  }))
);
