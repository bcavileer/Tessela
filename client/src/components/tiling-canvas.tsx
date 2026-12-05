import { useEffect, useRef, useState, useCallback } from 'react';
import { useCanvas } from '@/hooks/use-canvas';
import { TilingRenderer } from '@/lib/tiling-algorithms';
import { TilingState, CanvasState } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Maximize, MousePointer } from 'lucide-react';

interface TilingCanvasProps {
  tilingState: TilingState;
  onStateChange: (updates: Partial<TilingState>) => void;
  onCanvasStateChange?: (canvasState: CanvasState, mousePos: { x: number; y: number }) => void;
}

export function TilingCanvas({ tilingState, onStateChange, onCanvasStateChange }: TilingCanvasProps) {
  const { canvasRef, containerRef, getCanvasState } = useCanvas();
  const [canvasState, setCanvasState] = useState<CanvasState>({
    width: 0,
    height: 0,
    context: null,
    tileCount: 0,
    renderTime: 0,
    fps: 0 // Start with 0 FPS to show idle state
  });
  const [isRenderingActive, setIsRenderingActive] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);
  const animationFrameRef = useRef<number>();
  const pendingRenderRef = useRef<boolean>(false);
  const renderTimeoutRef = useRef<NodeJS.Timeout>();
  const lastPanTime = useRef<number>(0);
  const lastRenderTime = useRef<number>(0);
  const frameInterval = 1000 / 60; // 60 FPS limit
  const lastTilingStateRef = useRef<string>('');
  const actualRenderCount = useRef<number>(0);
  const lastFPSUpdate = useRef<number>(performance.now());
  
  // Off-screen canvas for double buffering
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPanState = useRef({ panX: 0, panY: 0, zoomLevel: 1 });
  const lastBlitTime = useRef<number>(0);
  const blitCount = useRef<number>(0);
  const isIdleTimeoutRef = useRef<NodeJS.Timeout>();

  // Initialize off-screen canvas for double buffering
  const BUFFER_PAD_RATIO = 0.75; // rendered margin on each side of the viewport

  const initOffscreenCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    
    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
    }
    
    const offscreen = offscreenCanvasRef.current;
    // Offscreen canvas is larger than the viewport for pan range.
    offscreen.width = Math.ceil(canvas.width * (1 + 2 * BUFFER_PAD_RATIO));
    offscreen.height = Math.ceil(canvas.height * (1 + 2 * BUFFER_PAD_RATIO));
    
    return offscreen.getContext('2d');
  }, [canvasRef]);

  // Check if we need to re-render the offscreen buffer (non-pan changes)
  const needsBufferUpdate = useCallback(() => {
    const currentStateKey = [
      tilingState.currentTiling,
      tilingState.zoomLevel,
      tilingState.colorScheme,
      tilingState.showGridLines,
      tilingState.tileSize,
      tilingState.rotation,
      tilingState.tileSpacing,
      JSON.stringify(tilingState.patternParams),
    ].join('|');
    
    if (currentStateKey !== lastTilingStateRef.current) {
      lastTilingStateRef.current = currentStateKey;
      return true;
    }
    return false;
  }, [tilingState]);

  // Render tiles to off-screen buffer (expensive operation, only when needed)
  const renderToBuffer = useCallback(() => {
    const offscreenCtx = initOffscreenCanvas();
    const canvas = canvasRef.current;
    if (!offscreenCtx || !offscreenCanvasRef.current || !canvas) return;

    setIsRenderingActive(true);
    
    const offscreen = offscreenCanvasRef.current;
    const padX = (offscreen.width - canvas.width) / 2;
    const padY = (offscreen.height - canvas.height) / 2;
    const renderer = new TilingRenderer(
      offscreenCtx,
      canvas.width,
      canvas.height,
      padX,
      padY
    );
    
    const { tileCount, renderTime } = renderer.renderTiling(tilingState.currentTiling, {
      zoomLevel: tilingState.zoomLevel,
      panX: tilingState.panX,
      panY: tilingState.panY,
      colorScheme: tilingState.colorScheme,
      showGridLines: tilingState.showGridLines,
      tileSize: tilingState.tileSize,
      rotation: tilingState.rotation,
      tileSpacing: tilingState.tileSpacing,
      patternParams: tilingState.patternParams
    });

    // Update canvas state with actual render count (only for expensive operations)
    const now = performance.now();
    actualRenderCount.current++;
    
    if (now - lastFPSUpdate.current >= 1000) {
      const fps = actualRenderCount.current; // This is actual expensive renders, not blits
      setCanvasState(prev => ({
        ...prev,
        tileCount,
        renderTime,
        width: canvasRef.current?.width || 0,
        height: canvasRef.current?.height || 0,
        context: canvasRef.current?.getContext('2d') || null,
        fps: fps
      }));
      actualRenderCount.current = 0;
      lastFPSUpdate.current = now;
    }
    
    // Store current pan state
    lastPanState.current = {
      panX: tilingState.panX,
      panY: tilingState.panY,
      zoomLevel: tilingState.zoomLevel
    };
    
    setIsRenderingActive(false);
  }, [tilingState, canvasRef, initOffscreenCanvas]);

  // Fast blit from buffer to visible canvas (optimized for performance).
  // Converts the world-space pan delta to screen pixels (zoom + rotation).
  // Returns false when the pan has moved outside the buffered area.
  const blitToScreen = useCallback((): boolean => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const offscreen = offscreenCanvasRef.current;
    
    if (!ctx || !canvas || !offscreen) return true;

    // World pan delta since the buffer was rendered → screen pixels.
    const dwx = tilingState.panX - lastPanState.current.panX;
    const dwy = tilingState.panY - lastPanState.current.panY;
    const theta = (tilingState.rotation * Math.PI) / 180;
    const z = tilingState.zoomLevel;
    const dx = (dwx * Math.cos(theta) - dwy * Math.sin(theta)) * z;
    const dy = (dwx * Math.sin(theta) + dwy * Math.cos(theta)) * z;
    
    const padX = (offscreen.width - canvas.width) / 2;
    const padY = (offscreen.height - canvas.height) / 2;
    const sourceX = padX - dx;
    const sourceY = padY - dy;

    // Pan exceeded the buffered area: caller must re-render the buffer.
    if (
      sourceX < 0 || sourceY < 0 ||
      sourceX > 2 * padX || sourceY > 2 * padY
    ) {
      return false;
    }
    
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.drawImage(
      offscreen,
      Math.round(sourceX), Math.round(sourceY), canvas.width, canvas.height,
      0, 0, canvas.width, canvas.height
    );
    
    blitCount.current++;
    return true;
  }, [tilingState.panX, tilingState.panY, tilingState.rotation, tilingState.zoomLevel, canvasRef]);

  // Set canvas to idle state after a delay
  const setIdleState = useCallback(() => {
    // Clear any existing timeout
    if (isIdleTimeoutRef.current) {
      clearTimeout(isIdleTimeoutRef.current);
    }
    
    // Set to idle after 500ms of no activity
    isIdleTimeoutRef.current = setTimeout(() => {
      setCanvasState(prev => ({ ...prev, fps: 0 }));
      setIsRenderingActive(false);
    }, 500);
  }, []);

  // Main render function that decides whether to re-render buffer or just blit
  const renderTiling = useCallback(() => {
    // Throttle to 60 FPS maximum for optimal smoothness
    const now = performance.now();
    if (now - lastBlitTime.current < 16) { // ~60 FPS
      return;
    }
    lastBlitTime.current = now;
    
    // Clear idle timeout since we're actively rendering
    if (isIdleTimeoutRef.current) {
      clearTimeout(isIdleTimeoutRef.current);
    }
    
    // Re-render the buffer when settings changed, when it doesn't exist yet,
    // or when panning has moved beyond the buffered area.
    if (!offscreenCanvasRef.current || needsBufferUpdate()) {
      renderToBuffer();
    }
    
    // Use requestAnimationFrame for the smoothest possible blitting
    requestAnimationFrame(() => {
      if (!blitToScreen()) {
        // Pan escaped the buffer: render at the new pan position and retry.
        renderToBuffer();
        blitToScreen();
      }
      // Set idle state after rendering is complete
      setIdleState();
    });
  }, [needsBufferUpdate, renderToBuffer, blitToScreen, setIdleState]);

  // Simple render call
  const triggerRender = useCallback(() => {
    renderTiling();
  }, [renderTiling]);

  // Remove the separate animation loop since we're tracking FPS in renderTiling
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    triggerRender();
  }, [tilingState, triggerRender]);

  // Notify parent of canvas state changes
  useEffect(() => {
    if (onCanvasStateChange) {
      onCanvasStateChange(canvasState, mousePos);
    }
  }, [canvasState, mousePos, onCanvasStateChange]);

  // Convert a screen-pixel drag delta to a world-space pan delta
  // (inverse of the renderer's rotate+zoom transform).
  const screenDeltaToWorld = useCallback(
    (dx: number, dy: number) => {
      const theta = (-tilingState.rotation * Math.PI) / 180;
      const z = tilingState.zoomLevel;
      return {
        x: (dx * Math.cos(theta) - dy * Math.sin(theta)) / z,
        y: (dx * Math.sin(theta) + dy * Math.cos(theta)) / z,
      };
    },
    [tilingState.rotation, tilingState.zoomLevel]
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsPanning(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setMousePos({ 
        x: Math.round(e.clientX - rect.left), 
        y: Math.round(e.clientY - rect.top) 
      });
    }

    if (isPanning) {
      const deltaX = e.clientX - lastMousePos.x;
      const deltaY = e.clientY - lastMousePos.y;
      const world = screenDeltaToWorld(deltaX, deltaY);
      
      onStateChange({
        panX: tilingState.panX + world.x,
        panY: tilingState.panY + world.y
      });
      
      setLastMousePos({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'move';
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    // Only zoom if Ctrl key is held down
    if (!e.ctrlKey) {
      return;
    }
    
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(5, tilingState.zoomLevel * delta));
    onStateChange({ zoomLevel: newZoom });
  };



  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Two finger touch - prepare for pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      setLastTouchDistance(distance);
    } else if (e.touches.length === 1) {
      // Single finger touch - prepare for panning
      const touch = e.touches[0];
      setIsPanning(true);
      setLastMousePos({ x: touch.clientX, y: touch.clientY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    
    if (e.touches.length === 2 && lastTouchDistance !== null) {
      // Two finger move - pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      const scale = currentDistance / lastTouchDistance;
      const newZoom = Math.max(0.1, Math.min(5, tilingState.zoomLevel * scale));
      onStateChange({ zoomLevel: newZoom });
      setLastTouchDistance(currentDistance);
    } else if (e.touches.length === 1 && isPanning) {
      // Single finger move - panning
      const touch = e.touches[0];
      const deltaX = touch.clientX - lastMousePos.x;
      const deltaY = touch.clientY - lastMousePos.y;
      const world = screenDeltaToWorld(deltaX, deltaY);
      
      onStateChange({
        panX: tilingState.panX + world.x,
        panY: tilingState.panY + world.y
      });
      
      setLastMousePos({ x: touch.clientX, y: touch.clientY });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      setLastTouchDistance(null);
    }
    if (e.touches.length === 0) {
      setIsPanning(false);
    }
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(5, tilingState.zoomLevel * 1.2);
    onStateChange({ zoomLevel: newZoom });
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(0.1, tilingState.zoomLevel * 0.8);
    onStateChange({ zoomLevel: newZoom });
  };

  const handleFitToScreen = () => {
    onStateChange({
      zoomLevel: 1,
      panX: 0,
      panY: 0
    });
  };

  const handleFullscreen = () => {
    if (containerRef.current) {
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    }
  };

  return (
    <div ref={containerRef} className="tiling-canvas-component flex-1 relative bg-white h-full">
      <canvas
        ref={canvasRef}
        className="tiling-canvas w-full h-full cursor-move"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
      
      {/* Overlay Controls */}
      <div className="absolute top-4 right-4 space-y-2">
        <Button
          variant="outline"
          size="icon"
          className="bg-white shadow-md"
          onClick={handleZoomIn}
          title="Zoom In"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="bg-white shadow-md"
          onClick={handleZoomOut}
          title="Zoom Out"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="bg-white shadow-md"
          onClick={handleFitToScreen}
          title="Fit to Screen"
        >
          <Maximize className="h-4 w-4" />
        </Button>
      </div>



      {/* Loading Indicator */}
      {tilingState.isLoading && (
        <div className="loading-overlay absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="loading-content bg-white rounded-lg shadow-lg p-4 flex items-center space-x-3">
            <div className="loading-spinner animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
            <span className="loading-text text-gray-700">Generating tiling...</span>
          </div>
        </div>
      )}
    </div>
  );
}
