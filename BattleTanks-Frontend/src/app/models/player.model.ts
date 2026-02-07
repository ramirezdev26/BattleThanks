export interface Player {
  id: string;
  name: string;
  x: number;
  y: number;
  direction?: string;
  health: number;
  isActive: boolean;
}
