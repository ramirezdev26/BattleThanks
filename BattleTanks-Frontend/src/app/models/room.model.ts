export interface Room {
  id: number;
  name: string;
  mapName: string | null;
  currentPlayers: number;
  maxPlayers: number;
  status: string;
  createdAt: string;
  isFull: boolean;
}

export interface CreateRoomRequest {
  name: string;
  mapName?: string;
  maxPlayers: number;
}
