// Web Worker for offloading tile generation computations
import { Point, Tile, TilingType, PatternParameters } from '@/types/tiling';

// Message types for communication with main thread
interface TilingWorkerMessage {
  id: string;
  type: 'generateTiles';
  tilingType: TilingType;
  tileSize: number;
  width: number;
  height: number;
  zoomLevel: number;
  panX: number;
  panY: number;
  rotation: number;
  patternParams?: PatternParameters;
}

interface TilingWorkerResponse {
  id: string;
  tiles: Tile[];
  computeTime: number;
}

// Tile generation functions (extracted from TilingRenderer)
function generateSquareTiling(tileSize: number, width: number, height: number, zoomLevel: number, panX: number, panY: number): Tile[] {
  const tiles: Tile[] = [];
  const adjustedSize = tileSize * zoomLevel;
  
  // Calculate visible bounds with some padding
  const padding = adjustedSize * 2;
  const startX = Math.floor((-panX - padding) / adjustedSize) * adjustedSize;
  const startY = Math.floor((-panY - padding) / adjustedSize) * adjustedSize;
  const endX = Math.ceil((width - panX + padding) / adjustedSize) * adjustedSize;
  const endY = Math.ceil((height - panY + padding) / adjustedSize) * adjustedSize;

  for (let x = startX; x < endX; x += adjustedSize) {
    for (let y = startY; y < endY; y += adjustedSize) {
      tiles.push({
        vertices: [
          { x, y },
          { x: x + adjustedSize, y },
          { x: x + adjustedSize, y: y + adjustedSize },
          { x, y: y + adjustedSize }
        ],
        center: { x: x + adjustedSize / 2, y: y + adjustedSize / 2 }
      });
    }
  }
  
  return tiles;
}

function generateTriangularTiling(tileSize: number, width: number, height: number, zoomLevel: number, panX: number, panY: number, patternParams?: PatternParameters): Tile[] {
  const tiles: Tile[] = [];
  const adjustedSize = tileSize * zoomLevel;
  const triangleHeight = (adjustedSize * Math.sqrt(3)) / 2;
  
  const padding = adjustedSize * 2;
  const startX = Math.floor((-panX - padding) / adjustedSize) * adjustedSize;
  const startY = Math.floor((-panY - padding) / triangleHeight) * triangleHeight;
  const endX = Math.ceil((width - panX + padding) / adjustedSize) * adjustedSize;
  const endY = Math.ceil((height - panY + padding) / triangleHeight) * triangleHeight;

  for (let row = 0; row * triangleHeight < endY - startY; row++) {
    const y = startY + row * triangleHeight;
    const isEvenRow = row % 2 === 0;
    
    for (let col = 0; col * adjustedSize < endX - startX; col++) {
      const x = startX + col * adjustedSize + (isEvenRow ? 0 : adjustedSize / 2);
      
      if (isEvenRow) {
        // Upward triangle
        tiles.push({
          vertices: [
            { x: x + adjustedSize / 2, y },
            { x: x + adjustedSize, y: y + triangleHeight },
            { x, y: y + triangleHeight }
          ],
          center: { x: x + adjustedSize / 2, y: y + triangleHeight / 2 }
        });
      } else {
        // Downward triangle
        tiles.push({
          vertices: [
            { x, y },
            { x: x + adjustedSize, y },
            { x: x + adjustedSize / 2, y: y + triangleHeight }
          ],
          center: { x: x + adjustedSize / 2, y: y + triangleHeight / 2 }
        });
      }
    }
  }
  
  return tiles;
}

function generateHexagonalTiling(tileSize: number, width: number, height: number, zoomLevel: number, panX: number, panY: number, patternParams?: PatternParameters): Tile[] {
  const tiles: Tile[] = [];
  const adjustedSize = tileSize * zoomLevel;
  
  // Hexagon dimensions
  const hexWidth = adjustedSize * 2;
  const hexHeight = hexWidth * Math.sqrt(3) / 2;
  const horizontalSpacing = hexWidth * 3 / 4;
  const verticalSpacing = hexHeight;
  
  const padding = Math.max(hexWidth, hexHeight);
  const startX = Math.floor((-panX - padding) / horizontalSpacing) * horizontalSpacing;
  const startY = Math.floor((-panY - padding) / verticalSpacing) * verticalSpacing;
  const endX = Math.ceil((width - panX + padding) / horizontalSpacing) * horizontalSpacing;
  const endY = Math.ceil((height - panY + padding) / verticalSpacing) * verticalSpacing;

  for (let row = 0; row * verticalSpacing < endY - startY + verticalSpacing; row++) {
    const y = startY + row * verticalSpacing;
    const isEvenRow = row % 2 === 0;
    
    for (let col = 0; col * horizontalSpacing < endX - startX + horizontalSpacing; col++) {
      const x = startX + col * horizontalSpacing + (isEvenRow ? 0 : horizontalSpacing / 2);
      
      // Generate hexagon vertices
      const vertices: Point[] = [];
      const centerX = x + hexWidth / 2;
      const centerY = y + hexHeight / 2;
      
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        vertices.push({
          x: centerX + adjustedSize * Math.cos(angle),
          y: centerY + adjustedSize * Math.sin(angle)
        });
      }
      
      tiles.push({
        vertices,
        center: { x: centerX, y: centerY }
      });
    }
  }
  
  return tiles;
}

// Main worker message handler
self.onmessage = function(e: MessageEvent<TilingWorkerMessage>) {
  const { id, type, tilingType, tileSize, width, height, zoomLevel, panX, panY, rotation, patternParams } = e.data;
  
  if (type !== 'generateTiles') {
    return;
  }
  
  const startTime = performance.now();
  let tiles: Tile[] = [];
  
  try {
    switch (tilingType) {
      case 'square':
        tiles = generateSquareTiling(tileSize, width, height, zoomLevel, panX, panY);
        break;
      case 'triangular':
        tiles = generateTriangularTiling(tileSize, width, height, zoomLevel, panX, panY, patternParams);
        break;
      case 'hexagonal':
        tiles = generateHexagonalTiling(tileSize, width, height, zoomLevel, panX, panY, patternParams);
        break;
      default:
        // For complex tilings, fall back to main thread
        tiles = [];
    }
    
    const computeTime = performance.now() - startTime;
    
    const response: TilingWorkerResponse = {
      id,
      tiles,
      computeTime
    };
    
    self.postMessage(response);
  } catch (error) {
    console.error('Tiling Worker Error:', error);
    // Send empty tiles array on error
    self.postMessage({ id, tiles: [], computeTime: 0 });
  }
};