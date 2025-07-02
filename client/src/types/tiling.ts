export type TilingType = 
  | 'square' 
  | 'triangular' 
  | 'hexagonal' 
  | 'truncated-square' 
  | 'trihexagonal' 
  | 'snub-square' 
  | 'penrose' 
  | 'ammann-beenker';

export type ColorScheme = 'default' | 'rainbow' | 'monochrome' | 'pastel';

export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'instant';

export interface TilingDefinition {
  id: TilingType;
  name: string;
  notation: string;
  type: 'Regular' | 'Semi-Regular' | 'Non-Periodic';
  periodic: boolean;
  symmetryGroup: string;
  description: string;
  icon: string;
}

export interface TilingState {
  currentTiling: TilingType;
  zoomLevel: number;
  panX: number;
  panY: number;
  colorScheme: ColorScheme;
  showGridLines: boolean;
  animationSpeed: AnimationSpeed;
  tileSize: number;
  rotation: number;
  isLoading: boolean;
}

export interface CanvasState {
  width: number;
  height: number;
  context: CanvasRenderingContext2D | null;
  tileCount: number;
  renderTime: number;
  fps: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Tile {
  vertices: Point[];
  center: Point;
  color?: string;
}
