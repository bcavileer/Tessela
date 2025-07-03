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
    fps: 60
  });
  const [isRenderingActive, setIsRenderingActive] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);
  const animationFrameRef = useRef<number>();
  const lastFrameTime = useRef<number>(0);
  const frameCount = useRef<number>(0);
  const pendingRenderRef = useRef<boolean>(false);
  const renderTimeoutRef = useRef<NodeJS.Timeout>();
  const lastPanTime = useRef<number>(0);
  const lastRenderTime = useRef<number>(0);
  const frameInterval = 1000 / 60; // 60 FPS limit
  const lastTilingStateRef = useRef<string>('');
  const actualRenderCount = useRef<number>(0);
  const lastFPSUpdate = useRef<number>(0);

  // Check if state has actually changed to avoid unnecessary renders
  const hasStateChanged = useCallback(() => {
    const currentStateKey = JSON.stringify({
      tiling: tilingState.currentTiling,
      zoom: Math.round(tilingState.zoomLevel * 100) / 100, // Round to avoid micro-changes
      panX: Math.round(tilingState.panX),
      panY: Math.round(tilingState.panY),
      colorScheme: tilingState.colorScheme,
      gridLines: tilingState.showGridLines,
      tileSize: tilingState.tileSize,
      rotation: tilingState.rotation,
      renderMode: tilingState.renderingMode,
      patternParams: tilingState.patternParams
    });
    
    if (currentStateKey !== lastTilingStateRef.current) {
      lastTilingStateRef.current = currentStateKey;
      return true;
    }
    return false;
  }, [tilingState]);

  const renderTiling = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (!ctx || !canvas || pendingRenderRef.current) return;

    // Skip render if nothing changed
    if (!hasStateChanged()) {
      setIsRenderingActive(false);
      // Update FPS to 0 when no rendering is happening
      const now = performance.now();
      if (now - lastFPSUpdate.current >= 1000) {
        setCanvasState(prev => ({ ...prev, fps: 0 }));
        lastFPSUpdate.current = now;
      }
      return;
    }

    setIsRenderingActive(true);

    // Enforce 60 FPS limit
    const now = performance.now();
    if (now - lastRenderTime.current < frameInterval) {
      // Schedule render for next available frame slot
      setTimeout(() => renderTiling(), frameInterval - (now - lastRenderTime.current));
      return;
    }

    lastRenderTime.current = now;
    pendingRenderRef.current = true;

    // Use requestAnimationFrame for smooth rendering
    requestAnimationFrame(() => {
      const startTime = performance.now();
      
      const renderer = new TilingRenderer(ctx, canvas.width, canvas.height);
      const { tileCount, renderTime } = renderer.renderTiling(tilingState.currentTiling, {
        zoomLevel: tilingState.zoomLevel,
        panX: tilingState.panX,
        panY: tilingState.panY,
        colorScheme: tilingState.colorScheme,
        showGridLines: tilingState.showGridLines,
        tileSize: tilingState.tileSize,
        rotation: tilingState.rotation,
        patternParams: tilingState.patternParams
      });

      // Calculate actual render FPS (only count when actually rendering)
      actualRenderCount.current++;
      const currentTime = performance.now();
      
      if (currentTime - lastFPSUpdate.current >= 1000) {
        const actualFPS = Math.round((actualRenderCount.current * 1000) / (currentTime - lastFPSUpdate.current));
        setCanvasState(prev => ({
          ...prev,
          tileCount,
          renderTime,
          width: canvas.width,
          height: canvas.height,
          context: ctx,
          fps: actualFPS
        }));
        actualRenderCount.current = 0;
        lastFPSUpdate.current = currentTime;
      } else {
        setCanvasState(prev => ({
          ...prev,
          tileCount,
          renderTime,
          width: canvas.width,
          height: canvas.height,
          context: ctx
        }));
      }
      
      pendingRenderRef.current = false;
      
      // Set rendering as idle after completion
      setTimeout(() => setIsRenderingActive(false), 100);
    });
  }, [tilingState, canvasRef, onStateChange, hasStateChanged, frameInterval]);

  // Smart render that respects 60 FPS limit and only renders on changes
  const smartRender = useCallback(() => {
    renderTiling(); // Now includes built-in state change detection and FPS limiting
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
    smartRender();
    return () => {
      if (renderTimeoutRef.current) {
        clearTimeout(renderTimeoutRef.current);
      }
    };
  }, [smartRender]);

  // Notify parent of canvas state changes
  useEffect(() => {
    if (onCanvasStateChange) {
      onCanvasStateChange(canvasState, mousePos);
    }
  }, [canvasState, mousePos, onCanvasStateChange]);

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
      
      onStateChange({
        panX: tilingState.panX + deltaX,
        panY: tilingState.panY + deltaY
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
      
      onStateChange({
        panX: tilingState.panX + deltaX,
        panY: tilingState.panY + deltaY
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
