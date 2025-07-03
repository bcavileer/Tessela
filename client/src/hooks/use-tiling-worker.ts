import { useRef, useCallback, useEffect } from 'react';
import { TilingType, Tile, PatternParameters } from '@/types/tiling';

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

export function useTilingWorker() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRequestsRef = useRef<Map<string, (response: TilingWorkerResponse) => void>>(new Map());

  useEffect(() => {
    // Only use Web Worker for complex tilings that benefit from offloading
    if (typeof Worker !== 'undefined') {
      try {
        // Create worker from our tiling-worker.ts file
        workerRef.current = new Worker(
          new URL('../workers/tiling-worker.ts', import.meta.url),
          { type: 'module' }
        );

        workerRef.current.onmessage = (e: MessageEvent<TilingWorkerResponse>) => {
          const { id } = e.data;
          const callback = pendingRequestsRef.current.get(id);
          if (callback) {
            callback(e.data);
            pendingRequestsRef.current.delete(id);
          }
        };

        workerRef.current.onerror = (error) => {
          console.error('Tiling Worker Error:', error);
        };
      } catch (error) {
        console.warn('Web Worker not supported, falling back to main thread:', error);
      }
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  const generateTiles = useCallback(
    (
      tilingType: TilingType,
      options: {
        tileSize: number;
        width: number;
        height: number;
        zoomLevel: number;
        panX: number;
        panY: number;
        rotation: number;
        patternParams?: PatternParameters;
      }
    ): Promise<{ tiles: Tile[]; computeTime: number }> => {
      return new Promise((resolve) => {
        if (!workerRef.current) {
          // Fallback to immediate resolution for simpler tilings
          resolve({ tiles: [], computeTime: 0 });
          return;
        }

        // Only use worker for computationally expensive tilings
        const shouldUseWorker = ['penrose', 'ammann-beenker', 'snub-square'].includes(tilingType);
        
        if (!shouldUseWorker) {
          resolve({ tiles: [], computeTime: 0 });
          return;
        }

        const id = Math.random().toString(36).substring(2);
        
        pendingRequestsRef.current.set(id, (response) => {
          resolve({
            tiles: response.tiles,
            computeTime: response.computeTime
          });
        });

        const message: TilingWorkerMessage = {
          id,
          type: 'generateTiles',
          tilingType,
          tileSize: options.tileSize,
          width: options.width,
          height: options.height,
          zoomLevel: options.zoomLevel,
          panX: options.panX,
          panY: options.panY,
          rotation: options.rotation,
          patternParams: options.patternParams
        };

        workerRef.current.postMessage(message);
      });
    },
    []
  );

  return {
    generateTiles,
    isWorkerSupported: !!workerRef.current
  };
}