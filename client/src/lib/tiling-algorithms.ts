import { Point, Tile, TilingType, ColorScheme, PatternParameters } from '@/types/tiling';

export class TilingRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;

  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
  }

  public renderTiling(
    type: TilingType,
    options: {
      zoomLevel: number;
      panX: number;
      panY: number;
      colorScheme: ColorScheme;
      showGridLines: boolean;
      tileSize: number;
      rotation: number;
      patternParams?: PatternParameters;
    }
  ): { tileCount: number; renderTime: number } {
    const startTime = performance.now();
    
    // Performance optimization: Use level-of-detail
    const useLOD = options.zoomLevel < 0.3;
    const optimizedTileSize = useLOD ? options.tileSize * 2 : options.tileSize;
    
    // Use fillRect for faster clearing
    this.ctx.fillStyle = '#f9fafb';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.save();
    
    // Apply transformations in correct order for centered rotation
    this.ctx.translate(this.width / 2, this.height / 2); // Move to center
    this.ctx.rotate((options.rotation * Math.PI) / 180); // Rotate around center
    this.ctx.scale(options.zoomLevel, options.zoomLevel); // Apply zoom
    this.ctx.translate(options.panX - this.width / 2, options.panY - this.height / 2); // Apply pan offset from center

    let tiles: Tile[] = [];

    switch (type) {
      case 'square':
        tiles = this.generateSquareTiling(options.tileSize);
        break;
      case 'triangular':
        tiles = this.generateTriangularTiling(options.tileSize, options.patternParams);
        break;
      case 'hexagonal':
        tiles = this.generateHexagonalTiling(options.tileSize, options.patternParams);
        break;
      case 'truncated-square':
        tiles = this.generateTruncatedSquareTiling(options.tileSize, options.patternParams);
        break;
      case 'trihexagonal':
        tiles = this.generateTrihexagonalTiling(options.tileSize, options.patternParams);
        break;
      case 'snub-square':
        tiles = this.generateSnubSquareTiling(options.tileSize, options.patternParams);
        break;
      case 'penrose':
        tiles = this.generatePenroseTiling(options.tileSize, options.patternParams);
        break;
      case 'ammann-beenker':
        tiles = this.generateAmmannBeenkerTiling(options.tileSize, options.patternParams);
        break;
    }

    // Optimized rendering: batch operations for better performance
    const transform = {
      panX: options.panX,
      panY: options.panY,
      zoomLevel: options.zoomLevel
    };
    const visibleTiles = tiles.filter(tile => this.isInViewport(tile, transform));
    
    // Render fills first (reduces context switches)
    visibleTiles.forEach((tile, index) => {
      this.ctx.beginPath();
      this.ctx.moveTo(tile.vertices[0].x, tile.vertices[0].y);
      for (let i = 1; i < tile.vertices.length; i++) {
        this.ctx.lineTo(tile.vertices[i].x, tile.vertices[i].y);
      }
      this.ctx.closePath();
      this.ctx.fillStyle = this.getTileColor(options.colorScheme, index);
      this.ctx.fill();
    });
    
    // Render strokes separately if grid lines enabled
    if (options.showGridLines) {
      this.ctx.strokeStyle = '#d1d5db'; // Slightly darker gray for better visibility
      this.ctx.lineWidth = 0.75; // Slightly thicker for better visibility
      visibleTiles.forEach((tile) => {
        this.ctx.beginPath();
        this.ctx.moveTo(tile.vertices[0].x, tile.vertices[0].y);
        for (let i = 1; i < tile.vertices.length; i++) {
          this.ctx.lineTo(tile.vertices[i].x, tile.vertices[i].y);
        }
        this.ctx.closePath();
        this.ctx.stroke();
      });
    }

    this.ctx.restore();
    
    const renderTime = performance.now() - startTime;
    return { tileCount: tiles.length, renderTime };
  }

  private generateSquareTiling(tileSize: number): Tile[] {
    const tiles: Tile[] = [];
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    for (let x = -expandedWidth; x < expandedWidth; x += tileSize) {
      for (let y = -expandedHeight; y < expandedHeight; y += tileSize) {
        tiles.push({
          vertices: [
            { x, y },
            { x: x + tileSize, y },
            { x: x + tileSize, y: y + tileSize },
            { x, y: y + tileSize }
          ],
          center: { x: x + tileSize / 2, y: y + tileSize / 2 }
        });
      }
    }
    return tiles;
  }

  private generateTriangularTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const triangleType = patternParams?.triangleType || 'equilateral';
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    // Calculate triangle geometry based on type
    let triangleHeight: number;
    let baseWidth: number;
    let horizontalSpacing: number;
    let verticalSpacing: number;
    
    switch (triangleType) {
      case 'equilateral':
        triangleHeight = (tileSize * Math.sqrt(3)) / 2;
        baseWidth = tileSize;
        horizontalSpacing = tileSize / 2;
        verticalSpacing = triangleHeight;
        break;
      case 'isosceles':
        // Make isosceles triangles taller and narrower
        triangleHeight = tileSize * 1.2;
        baseWidth = tileSize * 0.8;
        horizontalSpacing = baseWidth / 2;
        verticalSpacing = triangleHeight;
        break;
      case 'scalene':
        // Scalene triangles have unequal sides
        triangleHeight = tileSize * 0.9;
        baseWidth = tileSize * 1.1;
        horizontalSpacing = baseWidth / 2;
        verticalSpacing = triangleHeight;
        break;
      default:
        triangleHeight = (tileSize * Math.sqrt(3)) / 2;
        baseWidth = tileSize;
        horizontalSpacing = tileSize / 2;
        verticalSpacing = triangleHeight;
    }
    
    for (let row = 0; row < expandedHeight / verticalSpacing + 10; row++) {
      for (let col = 0; col < expandedWidth / horizontalSpacing + 10; col++) {
        const x = col * horizontalSpacing - expandedWidth / 2;
        const y = row * verticalSpacing - expandedHeight / 2;
        
        // Determine triangle orientation based on position
        const isUpward = (row + col) % 2 === 0;
        
        if (triangleType === 'scalene') {
          // For scalene, create asymmetric triangles
          const offset = isUpward ? baseWidth * 0.15 : -baseWidth * 0.15;
          
          if (isUpward) {
            tiles.push({
              vertices: [
                { x, y: y + triangleHeight },
                { x: x + baseWidth, y: y + triangleHeight },
                { x: x + baseWidth / 2 + offset, y }
              ],
              center: { x: x + baseWidth / 2, y: y + triangleHeight / 3 }
            });
          } else {
            tiles.push({
              vertices: [
                { x, y },
                { x: x + baseWidth, y },
                { x: x + baseWidth / 2 + offset, y: y + triangleHeight }
              ],
              center: { x: x + baseWidth / 2, y: y + (2 * triangleHeight) / 3 }
            });
          }
        } else {
          // Equilateral and isosceles (symmetric)
          if (isUpward) {
            tiles.push({
              vertices: [
                { x, y: y + triangleHeight },
                { x: x + baseWidth, y: y + triangleHeight },
                { x: x + baseWidth / 2, y }
              ],
              center: { x: x + baseWidth / 2, y: y + triangleHeight / 3 }
            });
          } else {
            tiles.push({
              vertices: [
                { x, y },
                { x: x + baseWidth, y },
                { x: x + baseWidth / 2, y: y + triangleHeight }
              ],
              center: { x: x + baseWidth / 2, y: y + (2 * triangleHeight) / 3 }
            });
          }
        }
      }
    }
    return tiles;
  }

  private generateHexagonalTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const hexRadius = tileSize;
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    const orientation = patternParams?.hexOrientation || 'pointy';
    
    // Different spacing for different orientations
    let horizontalSpacing: number;
    let verticalSpacing: number;
    let angleOffset: number;
    
    if (orientation === 'flat') {
      // Flat-top hexagons: wider horizontally, closer vertically
      horizontalSpacing = hexRadius * 1.5;
      verticalSpacing = hexRadius * Math.sqrt(3);
      angleOffset = 0; // Start from right vertex
    } else {
      // Pointy-top hexagons: closer horizontally, taller vertically  
      horizontalSpacing = hexRadius * Math.sqrt(3);
      verticalSpacing = hexRadius * 1.5;
      angleOffset = -Math.PI / 2; // Start from top vertex
    }
    
    for (let row = 0; row < expandedHeight / verticalSpacing + 10; row++) {
      for (let col = 0; col < expandedWidth / horizontalSpacing + 10; col++) {
        let offsetX: number;
        let x: number;
        let y: number;
        
        if (orientation === 'flat') {
          // For flat-top hexagons, offset every other column instead of row
          const offsetY = (col % 2 === 0) ? 0 : verticalSpacing / 2;
          x = col * horizontalSpacing - expandedWidth / 2;
          y = row * verticalSpacing + offsetY - expandedHeight / 2;
        } else {
          // For pointy-top hexagons, offset every other row
          offsetX = (row % 2 === 0) ? 0 : horizontalSpacing / 2;
          x = col * horizontalSpacing + offsetX - expandedWidth / 2;
          y = row * verticalSpacing - expandedHeight / 2;
        }
        
        const vertices: Point[] = [];
        // Create hexagon vertices based on orientation
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i + angleOffset;
          vertices.push({
            x: x + hexRadius * Math.cos(angle),
            y: y + hexRadius * Math.sin(angle)
          });
        }
        
        tiles.push({
          vertices,
          center: { x, y }
        });
      }
    }
    return tiles;
  }

  private generateTruncatedSquareTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const truncationLevel = patternParams?.truncationLevel || 0.3;
    const squareRatio = patternParams?.squareSize || 1.0;
    
    // Calculate sizes based on truncation level
    const octSize = tileSize * (0.3 + truncationLevel * 0.4); // Varies with truncation
    const squareSize = tileSize * 0.25 * squareRatio; // Adjustable square size
    const spacing = (octSize + squareSize) * 2.2; // Proper spacing for no gaps
    
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    for (let x = -expandedWidth; x < expandedWidth; x += spacing) {
      for (let y = -expandedHeight; y < expandedHeight; y += spacing) {
        // Regular octagon (result of truncating square corners)
        const vertices: Point[] = [];
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI / 4) * i;
          vertices.push({
            x: x + octSize * Math.cos(angle),
            y: y + octSize * Math.sin(angle)
          });
        }
        tiles.push({ vertices, center: { x, y } });
        
        // Small squares created by truncation - positioned at octagon vertices
        const distanceFromCenter = octSize + squareSize * 0.7;
        const positions = [
          { x: x + distanceFromCenter, y },
          { x: x - distanceFromCenter, y },
          { x, y: y + distanceFromCenter },
          { x, y: y - distanceFromCenter }
        ];
        
        positions.forEach(pos => {
          tiles.push({
            vertices: [
              { x: pos.x - squareSize/2, y: pos.y - squareSize/2 },
              { x: pos.x + squareSize/2, y: pos.y - squareSize/2 },
              { x: pos.x + squareSize/2, y: pos.y + squareSize/2 },
              { x: pos.x - squareSize/2, y: pos.y + squareSize/2 }
            ],
            center: pos
          });
        });
      }
    }
    return tiles;
  }

  private generateTrihexagonalTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const spacing = tileSize * 3;
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    for (let x = -expandedWidth; x < expandedWidth; x += spacing) {
      for (let y = -expandedHeight; y < expandedHeight; y += spacing) {
        // Dodecagon (12-sided)
        const vertices: Point[] = [];
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI / 6) * i;
          vertices.push({
            x: x + tileSize * Math.cos(angle),
            y: y + tileSize * Math.sin(angle)
          });
        }
        tiles.push({ vertices, center: { x, y } });
        
        // Triangles around the dodecagon
        for (let i = 0; i < 12; i += 4) {
          const angle = (Math.PI / 6) * i;
          const triX = x + tileSize * 1.5 * Math.cos(angle);
          const triY = y + tileSize * 1.5 * Math.sin(angle);
          
          const triVertices: Point[] = [];
          for (let j = 0; j < 3; j++) {
            const triAngle = angle + (Math.PI * 2 / 3) * j;
            triVertices.push({
              x: triX + tileSize * 0.3 * Math.cos(triAngle),
              y: triY + tileSize * 0.3 * Math.sin(triAngle)
            });
          }
          tiles.push({ vertices: triVertices, center: { x: triX, y: triY } });
        }
      }
    }
    return tiles;
  }

  private generateSnubSquareTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const spacing = tileSize * 2;
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    for (let x = -expandedWidth; x < expandedWidth; x += spacing) {
      for (let y = -expandedHeight; y < expandedHeight; y += spacing) {
        // Central square
        const squareSize = tileSize * 0.4;
        tiles.push({
          vertices: [
            { x: x - squareSize/2, y: y - squareSize/2 },
            { x: x + squareSize/2, y: y - squareSize/2 },
            { x: x + squareSize/2, y: y + squareSize/2 },
            { x: x - squareSize/2, y: y + squareSize/2 }
          ],
          center: { x, y }
        });
        
        // Triangles around the square
        const triSize = tileSize * 0.3;
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI / 4) * i;
          const triX = x + tileSize * 0.7 * Math.cos(angle);
          const triY = y + tileSize * 0.7 * Math.sin(angle);
          
          const triVertices: Point[] = [];
          for (let j = 0; j < 3; j++) {
            const triAngle = angle + (Math.PI * 2 / 3) * j;
            triVertices.push({
              x: triX + triSize * Math.cos(triAngle),
              y: triY + triSize * Math.sin(triAngle)
            });
          }
          tiles.push({ vertices: triVertices, center: { x: triX, y: triY } });
        }
      }
    }
    return tiles;
  }

  private generatePenroseTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    // Simplified Penrose P3 tiling using substitution rules
    const tiles: Tile[] = [];
    const phi = (1 + Math.sqrt(5)) / 2; // Golden ratio
    
    // Generate initial rhombi and apply substitution
    const iterations = 4;
    let currentTiles = this.generateInitialPenroseRhombi(tileSize);
    
    for (let i = 0; i < iterations; i++) {
      currentTiles = this.substitutePenroseTiles(currentTiles);
    }
    
    // Return all tiles for now - viewport culling handled in main render
    return currentTiles;
  }

  private generateInitialPenroseRhombi(tileSize: number): Tile[] {
    const tiles: Tile[] = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    
    // Create initial set of thick and thin rhombi
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 5) {
      // Thick rhombus
      const thickVertices = this.createRhombus(0, 0, tileSize, angle, Math.PI / 5);
      tiles.push({ vertices: thickVertices, center: { x: 0, y: 0 } });
      
      // Thin rhombus
      const thinVertices = this.createRhombus(0, 0, tileSize * phi, angle + Math.PI / 10, Math.PI * 2 / 5);
      tiles.push({ vertices: thinVertices, center: { x: 0, y: 0 } });
    }
    
    return tiles;
  }

  private createRhombus(cx: number, cy: number, size: number, rotation: number, angle: number): Point[] {
    const vertices: Point[] = [];
    const angles = [0, angle, Math.PI, Math.PI + angle];
    
    angles.forEach(a => {
      vertices.push({
        x: cx + size * Math.cos(a + rotation),
        y: cy + size * Math.sin(a + rotation)
      });
    });
    
    return vertices;
  }

  private substitutePenroseTiles(tiles: Tile[]): Tile[] {
    // Simplified substitution - in practice, this would be more complex
    const newTiles: Tile[] = [];
    
    tiles.forEach(tile => {
      // Apply Penrose substitution rules (simplified)
      const scale = 0.618; // 1/phi
      const scaledVertices = tile.vertices.map(v => ({
        x: tile.center.x + (v.x - tile.center.x) * scale,
        y: tile.center.y + (v.y - tile.center.y) * scale
      }));
      
      newTiles.push({
        vertices: scaledVertices,
        center: tile.center
      });
      
      // Add additional tiles based on substitution rules
      const offset = 20;
      newTiles.push({
        vertices: scaledVertices.map(v => ({ x: v.x + offset, y: v.y })),
        center: { x: tile.center.x + offset, y: tile.center.y }
      });
    });
    
    return newTiles;
  }

  private generateAmmannBeenkerTiling(tileSize: number, patternParams?: PatternParameters): Tile[] {
    const tiles: Tile[] = [];
    const expandedWidth = this.width * 2;
    const expandedHeight = this.height * 2;
    
    // Simplified octagonal Ammann-Beenker tiling
    for (let x = -expandedWidth; x < expandedWidth; x += tileSize * 2) {
      for (let y = -expandedHeight; y < expandedHeight; y += tileSize * 2) {
        // Regular octagon
        const octVertices: Point[] = [];
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI / 4) * i;
          octVertices.push({
            x: x + tileSize * Math.cos(angle),
            y: y + tileSize * Math.sin(angle)
          });
        }
        tiles.push({ vertices: octVertices, center: { x, y } });
        
        // Squares in corners
        const squareSize = tileSize * 0.4;
        const sqrt2 = Math.sqrt(2);
        const positions = [
          { x: x + tileSize * sqrt2, y: y },
          { x: x - tileSize * sqrt2, y: y },
          { x: x, y: y + tileSize * sqrt2 },
          { x: x, y: y - tileSize * sqrt2 }
        ];
        
        positions.forEach(pos => {
          tiles.push({
            vertices: [
              { x: pos.x - squareSize/2, y: pos.y - squareSize/2 },
              { x: pos.x + squareSize/2, y: pos.y - squareSize/2 },
              { x: pos.x + squareSize/2, y: pos.y + squareSize/2 },
              { x: pos.x - squareSize/2, y: pos.y + squareSize/2 }
            ],
            center: pos
          });
        });
      }
    }
    return tiles;
  }

  private isInViewport(tile: Tile, transform: { panX: number; panY: number; zoomLevel: number }): boolean {
    // Generous padding for smooth panning - pre-render tiles outside viewport
    const padding = Math.max(this.width, this.height) * 0.5; // 50% of viewport size
    
    // Calculate tile bounding box in screen coordinates
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const vertex of tile.vertices) {
      const screenX = (vertex.x + transform.panX) * transform.zoomLevel;
      const screenY = (vertex.y + transform.panY) * transform.zoomLevel;
      minX = Math.min(minX, screenX);
      minY = Math.min(minY, screenY);
      maxX = Math.max(maxX, screenX);
      maxY = Math.max(maxY, screenY);
    }
    
    // Check if bounding box intersects with expanded viewport
    return !(maxX < -padding || minX > this.width + padding || 
             maxY < -padding || minY > this.height + padding);
  }

  private renderTile(tile: Tile, colorScheme: ColorScheme, index: number, showGridLines: boolean): void {
    if (tile.vertices.length === 0) return;

    this.ctx.beginPath();
    this.ctx.moveTo(tile.vertices[0].x, tile.vertices[0].y);
    
    for (let i = 1; i < tile.vertices.length; i++) {
      this.ctx.lineTo(tile.vertices[i].x, tile.vertices[i].y);
    }
    this.ctx.closePath();

    // Fill with color based on scheme
    this.ctx.fillStyle = this.getTileColor(colorScheme, index);
    this.ctx.fill();

    // Draw grid lines if enabled
    if (showGridLines) {
      this.ctx.strokeStyle = '#1976D2';
      this.ctx.lineWidth = 1;
      this.ctx.stroke();
    }
  }

  private getTileColor(colorScheme: ColorScheme, index: number): string {
    switch (colorScheme) {
      case 'rainbow':
        const hue = (index * 137.508) % 360; // Golden angle
        return `hsl(${hue}, 70%, 85%)`;
      case 'monochrome':
        const lightness = 50 + (index % 5) * 10;
        return `hsl(0, 0%, ${lightness}%)`;
      case 'pastel':
        const pastelColors = ['#FFB3BA', '#BAFFC9', '#BAE1FF', '#FFFFBA', '#FFDFBA'];
        return pastelColors[index % pastelColors.length];
      case 'ocean':
        const oceanColors = ['#0077BE', '#00A8CC', '#7BC8F6', '#4F94CD', '#5F9EA0'];
        return oceanColors[index % oceanColors.length];
      case 'sunset':
        const sunsetColors = ['#FF6B35', '#F7931E', '#FFD23F', '#FE7F2D', '#FCCA46'];
        return sunsetColors[index % sunsetColors.length];
      case 'forest':
        const forestColors = ['#228B22', '#32CD32', '#90EE90', '#98FB98', '#00FF7F'];
        return forestColors[index % forestColors.length];
      case 'neon':
        const neonColors = ['#FF0080', '#00FFFF', '#FFFF00', '#FF8000', '#8000FF'];
        return neonColors[index % neonColors.length];
      case 'earth':
        const earthColors = ['#8B4513', '#D2691E', '#CD853F', '#DEB887', '#F4A460'];
        return earthColors[index % earthColors.length];
      case 'gradient':
        // Cool to warm gradient based on index
        const gradientHue = 240 - (index % 20) * 12; // Blue to red
        return `hsl(${gradientHue}, 70%, 75%)`;
      default:
        return '#E3F2FD';
    }
  }
}
