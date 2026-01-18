import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { GameStore } from './game.store';
import { Player } from '../models/player.model';

describe('GameStore', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        GameStore
      ]
    });
  });

  it('should add player to store', () => {
    const store = TestBed.inject(GameStore);

    const player: Player = {
      id: '1',
      name: 'Test Player',
      x: 100,
      y: 200,
      health: 100,
      isActive: true
    };

    store.addPlayer(player);

    expect(store.players().length).toBe(1);
    expect(store.players()[0]).toEqual(player);
  });

  it('should update player position', () => {
    const store = TestBed.inject(GameStore);

    const player: Player = {
      id: '1',
      name: 'Test Player',
      x: 100,
      y: 200,
      health: 100,
      isActive: true
    };

    store.addPlayer(player);
    store.updatePlayerPosition('1', 300, 400);

    expect(store.players()[0].x).toBe(300);
    expect(store.players()[0].y).toBe(400);
  });

  it('should remove player from store', () => {
    const store = TestBed.inject(GameStore);

    const player: Player = {
      id: '1',
      name: 'Test Player',
      x: 100,
      y: 200,
      health: 100,
      isActive: true
    };

    store.addPlayer(player);
    expect(store.players().length).toBe(1);

    store.removePlayer('1');
    expect(store.players().length).toBe(0);
  });
});
