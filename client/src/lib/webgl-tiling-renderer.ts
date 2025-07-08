import { TilingType, ColorScheme, PatternParameters, Tile, Point } from '@/types/tiling';

/**
 * WebGL-accelerated tiling renderer for high-performance geometric pattern rendering
 * Leverages GPU parallel processing for significant performance improvements over Canvas 2D
 */
export class WebGLTilingRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram | null = null;
  private width: number;
  private height: number;
  private vertexBuffer: WebGLBuffer | null = null;
  private colorBuffer: WebGLBuffer | null = null;

  // Shader sources
  private vertexShaderSource = `
    attribute vec2 a_position;
    attribute vec3 a_color;
    uniform vec2 u_resolution;
    uniform vec2 u_translation;
    uniform float u_zoom;
    uniform float u_rotation;
    
    varying vec3 v_color;
    
    void main() {
      // Apply transformations in correct order for centered rotation
      vec2 center = u_resolution * 0.5;
      
      // Translate to center
      vec2 centeredPosition = a_position - center;
      
      // Apply rotation around center
      vec2 rotatedPosition = vec2(
        centeredPosition.x * cos(u_rotation) - centeredPosition.y * sin(u_rotation),
        centeredPosition.x * sin(u_rotation) + centeredPosition.y * cos(u_rotation)
      );
      
      // Apply zoom
      vec2 scaledPosition = rotatedPosition * u_zoom;
      
      // Apply translation from center
      vec2 translatedPosition = scaledPosition + u_translation + center;
      
      // Convert to clip space
      vec2 clipSpace = ((translatedPosition / u_resolution) * 2.0) - 1.0;
      
      gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
      v_color = a_color;
    }
  `;

  private fragmentShaderSource = `
    precision mediump float;
    varying vec3 v_color;
    
    void main() {
      gl_FragColor = vec4(v_color, 1.0);
    }
  `;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl');
    if (!gl) {
      throw new Error('WebGL not supported');
    }
    
    this.gl = gl;
    this.width = canvas.width;
    this.height = canvas.height;
    
    this.initShaders();
    this.initBuffers();
  }

  private initShaders(): void {
    const vertexShader = this.createShader(this.gl.VERTEX_SHADER, this.vertexShaderSource);
    const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, this.fragmentShaderSource);
    
    if (!vertexShader || !fragmentShader) {
      throw new Error('Failed to create shaders');
    }
    
    this.program = this.gl.createProgram();
    if (!this.program) {
      throw new Error('Failed to create WebGL program');
    }
    
    this.gl.attachShader(this.program, vertexShader);
    this.gl.attachShader(this.program, fragmentShader);
    this.gl.linkProgram(this.program);
    
    if (!this.gl.getProgramParameter(this.program, this.gl.LINK_STATUS)) {
      throw new Error('Failed to link WebGL program: ' + this.gl.getProgramInfoLog(this.program));
    }
  }

  private createShader(type: number, source: string): WebGLShader | null {
    const shader = this.gl.createShader(type);
    if (!shader) return null;
    
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', this.gl.getShaderInfoLog(shader));
      this.gl.deleteShader(shader);
      return null;
    }
    
    return shader;
  }

  private initBuffers(): void {
    this.vertexBuffer = this.gl.createBuffer();
    this.colorBuffer = this.gl.createBuffer();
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
    
    if (!this.program) {
      throw new Error('WebGL program not initialized');
    }

    // Clear canvas
    this.gl.clearColor(0.976, 0.980, 0.984, 1.0); // #f9fafb
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    
    // Use shader program
    this.gl.useProgram(this.program);
    
    // Generate tiles (reuse existing algorithms)
    const tiles = this.generateTiles(type, options.tileSize, options.patternParams);
    
    // Convert tiles to vertex data
    const { vertices, colors } = this.tilesToVertexData(tiles, options.colorScheme);
    
    // Upload vertex data to GPU
    this.uploadVertexData(vertices, colors);
    
    // Set uniforms
    this.setUniforms(options);
    
    // Draw triangles
    this.gl.drawArrays(this.gl.TRIANGLES, 0, vertices.length / 2);
    
    const renderTime = performance.now() - startTime;
    return { tileCount: tiles.length, renderTime };
  }

  private generateTiles(type: TilingType, tileSize: number, patternParams?: PatternParameters): Tile[] {
    // For now, implement a simple square tiling as proof of concept
    const tiles: Tile[] = [];
    const cols = Math.ceil(this.width / tileSize) + 4; // Extra padding
    const rows = Math.ceil(this.height / tileSize) + 4;
    
    for (let x = -2; x < cols; x++) {
      for (let y = -2; y < rows; y++) {
        const centerX = x * tileSize;
        const centerY = y * tileSize;
        const halfSize = tileSize / 2;
        
        tiles.push({
          vertices: [
            { x: centerX - halfSize, y: centerY - halfSize },
            { x: centerX + halfSize, y: centerY - halfSize },
            { x: centerX + halfSize, y: centerY + halfSize },
            { x: centerX - halfSize, y: centerY + halfSize }
          ],
          center: { x: centerX, y: centerY }
        });
      }
    }
    
    return tiles;
  }

  private tilesToVertexData(tiles: Tile[], colorScheme: ColorScheme): { vertices: number[]; colors: number[] } {
    const vertices: number[] = [];
    const colors: number[] = [];
    
    tiles.forEach((tile, index) => {
      // Convert quad to two triangles
      const v = tile.vertices;
      
      // Triangle 1: 0, 1, 2
      vertices.push(v[0].x, v[0].y, v[1].x, v[1].y, v[2].x, v[2].y);
      
      // Triangle 2: 0, 2, 3  
      vertices.push(v[0].x, v[0].y, v[2].x, v[2].y, v[3].x, v[3].y);
      
      // Colors for both triangles (6 vertices total)
      const color = this.getTileColor(colorScheme, index);
      for (let i = 0; i < 6; i++) {
        colors.push(color.r, color.g, color.b);
      }
    });
    
    return { vertices, colors };
  }

  private getTileColor(colorScheme: ColorScheme, index: number): { r: number; g: number; b: number } {
    // Convert color schemes to RGB values (0-1 range)
    switch (colorScheme) {
      case 'rainbow':
        const hue = (index % 12) * 30; // 12 colors
        return this.hslToRgb(hue, 70, 75);
      case 'ocean':
        const oceanHue = 200 + (index % 8) * 10;
        return this.hslToRgb(oceanHue, 60, 70);
      default:
        return { r: 0.89, g: 0.95, b: 0.99 }; // Default light blue
    }
  }

  private hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
    h /= 360;
    s /= 100;
    l /= 100;
    
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    
    return {
      r: hue2rgb(p, q, h + 1/3),
      g: hue2rgb(p, q, h),
      b: hue2rgb(p, q, h - 1/3)
    };
  }

  private uploadVertexData(vertices: number[], colors: number[]): void {
    if (!this.program) return;
    
    // Upload vertices
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vertexBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(vertices), this.gl.DYNAMIC_DRAW);
    
    const positionLocation = this.gl.getAttribLocation(this.program, 'a_position');
    this.gl.enableVertexAttribArray(positionLocation);
    this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
    
    // Upload colors
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.colorBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(colors), this.gl.DYNAMIC_DRAW);
    
    const colorLocation = this.gl.getAttribLocation(this.program, 'a_color');
    this.gl.enableVertexAttribArray(colorLocation);
    this.gl.vertexAttribPointer(colorLocation, 3, this.gl.FLOAT, false, 0, 0);
  }

  private setUniforms(options: {
    zoomLevel: number;
    panX: number;
    panY: number;
    rotation: number;
  }): void {
    if (!this.program) return;
    
    const resolutionLocation = this.gl.getUniformLocation(this.program, 'u_resolution');
    this.gl.uniform2f(resolutionLocation, this.width, this.height);
    
    const translationLocation = this.gl.getUniformLocation(this.program, 'u_translation');
    this.gl.uniform2f(translationLocation, options.panX, options.panY);
    
    const zoomLocation = this.gl.getUniformLocation(this.program, 'u_zoom');
    this.gl.uniform1f(zoomLocation, options.zoomLevel);
    
    const rotationLocation = this.gl.getUniformLocation(this.program, 'u_rotation');
    this.gl.uniform1f(rotationLocation, (options.rotation * Math.PI) / 180);
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.gl.viewport(0, 0, width, height);
  }
}