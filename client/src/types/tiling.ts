export type TilingType = 
  | 'square' 
  | 'triangular' 
  | 'hexagonal' 
  | 'truncated-square' 
  | 'trihexagonal' 
  | 'snub-square' 
  | 'penrose' 
  | 'ammann-beenker';

export type ColorScheme = 'default' | 'rainbow' | 'monochrome' | 'pastel' | 'ocean' | 'sunset' | 'forest' | 'neon' | 'earth' | 'gradient';

export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'instant';

export type RenderingMode = 'canvas2d' | 'webgl';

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
  renderingMode: RenderingMode;
  // Pattern-specific parameters
  patternParams: PatternParameters;
}

export interface PatternParameters {
  // Truncated Square specific
  truncationLevel?: number; // 0-1, how much to truncate
  squareSize?: number; // Relative size of squares vs octagons
  
  // Triangular specific
  triangleType?: 'equilateral' | 'isosceles' | 'scalene';
  
  // Hexagonal specific
  hexOrientation?: 'pointy' | 'flat';
  
  // Penrose specific
  penroseType?: 'P1' | 'P2' | 'P3';
  iterations?: number; // Number of substitution iterations
  
  // Ammann-Beenker specific
  octagonRatio?: number; // Ratio of octagon to square size
  
  // Snub Square specific
  snubAngle?: number; // Angle of rotation for snub configuration
  
  // Trihexagonal specific
  dodecagonSize?: number; // Relative size of dodecagons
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
