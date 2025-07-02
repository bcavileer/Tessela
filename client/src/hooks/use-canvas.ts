import { useEffect, useRef, useCallback } from 'react';
import { CanvasState } from '@/types/tiling';

export function useCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    
    // Scale for high DPI displays
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      ctx.scale(ratio, ratio);
    }
  }, []);

  useEffect(() => {
    resizeCanvas();
    
    const handleResize = () => {
      requestAnimationFrame(resizeCanvas);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [resizeCanvas]);

  const getCanvasState = useCallback((): CanvasState => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') || null;
    
    return {
      width: canvas?.width || 0,
      height: canvas?.height || 0,
      context: ctx,
      tileCount: 0,
      renderTime: 0,
      fps: 60
    };
  }, []);

  return {
    canvasRef,
    containerRef,
    resizeCanvas,
    getCanvasState
  };
}
