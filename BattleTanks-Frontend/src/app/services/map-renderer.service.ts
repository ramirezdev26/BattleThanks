import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class MapRendererService {
  private readonly TILE_SIZE = 32;

  drawMap(ctx: CanvasRenderingContext2D, mapa: number[][]): void {
    for (let y = 0; y < mapa.length; y++) {
      for (let x = 0; x < mapa[y].length; x++) {
        const tipo = mapa[y][x];
        this.drawTile(ctx, x, y, tipo);
      }
    }
  }

  private drawTile(ctx: CanvasRenderingContext2D, x: number, y: number, tipo: number): void {
    const pixelX = x * this.TILE_SIZE;
    const pixelY = y * this.TILE_SIZE;

    switch (tipo) {
      case 0: // Vacío
        ctx.fillStyle = '#000000';
        ctx.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        break;

      case 1: // Indestructible
        ctx.fillStyle = '#95A5A6';
        ctx.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        break;

      case 2: // Destructible
        ctx.fillStyle = '#E67E22';
        ctx.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);

        // Patrón simple de 4 cuadros
        ctx.fillStyle = '#D35400';
        const halfSize = this.TILE_SIZE / 2;
        const quarterSize = this.TILE_SIZE / 4;

        ctx.fillRect(pixelX + quarterSize / 2, pixelY + quarterSize / 2, quarterSize, quarterSize);
        ctx.fillRect(pixelX + halfSize + quarterSize / 2, pixelY + quarterSize / 2, quarterSize, quarterSize);
        ctx.fillRect(pixelX + quarterSize / 2, pixelY + halfSize + quarterSize / 2, quarterSize, quarterSize);
        ctx.fillRect(pixelX + halfSize + quarterSize / 2, pixelY + halfSize + quarterSize / 2, quarterSize, quarterSize);
        break;
    }
  }
}
