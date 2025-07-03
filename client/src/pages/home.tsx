import { useState } from 'react';
import { TilingCanvas } from '@/components/tiling-canvas';
import { TilingSidebar, TILING_DEFINITIONS } from '@/components/tiling-sidebar';
import { TilingControls } from '@/components/tiling-controls';
import { PatternControls } from '@/components/pattern-controls';
import { PWAInstallPrompt } from '@/components/pwa-install-prompt';
import { TilingState, TilingType, CanvasState } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { Grid3X3, HelpCircle, Settings, MousePointer, Maximize, Menu, X } from 'lucide-react';
import tessellationBg from '@assets/tessela_header-min_1751503903193.png';
import tessellaLogo from '@assets/android-icon-96x96.png';

const INITIAL_STATE: TilingState = {
  currentTiling: 'hexagonal',
  zoomLevel: 1.0,
  panX: 0,
  panY: 0,
  colorScheme: 'default',
  showGridLines: true, // Show grid lines by default to visualize mathematical structure
  animationSpeed: 'normal',
  tileSize: 40, // Larger tiles = fewer tiles = faster rendering
  rotation: 0,
  isLoading: false,
  renderingMode: 'canvas2d',
  patternParams: {
    truncationLevel: 0.3,
    squareSize: 1.0,
    triangleType: 'equilateral',
    hexOrientation: 'pointy',
    penroseType: 'P3',
    iterations: 4,
    octagonRatio: 1.0,
    snubAngle: 15,
    dodecagonSize: 1.0
  }
};

export default function Home() {
  const [tilingState, setTilingState] = useState<TilingState>(INITIAL_STATE);
  const [canvasState, setCanvasState] = useState<CanvasState>({
    width: 0,
    height: 0,
    context: null,
    tileCount: 0,
    renderTime: 0,
    fps: 60
  });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const updateTilingState = (updates: Partial<TilingState>) => {
    setTilingState(prev => ({ ...prev, ...updates }));
  };

  const handleTilingSelect = (tiling: TilingType) => {
    updateTilingState({ currentTiling: tiling });
  };

  const handleCanvasStateChange = (newCanvasState: CanvasState, newMousePos: { x: number; y: number }) => {
    setCanvasState(newCanvasState);
    setMousePos(newMousePos);
  };

  const handleFullscreen = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    
    if (!document.fullscreenElement) {
      canvas.parentElement?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleExportImage = async (options: { format: 'png' | 'jpg' | 'svg'; quality?: number; width: number; height: number }) => {
    const { format, quality = 0.9, width, height } = options;
    const currentCanvas = document.querySelector('canvas');
    if (!currentCanvas) return;

    const currentTilingDef = TILING_DEFINITIONS.find(t => t.id === tilingState.currentTiling);
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `tessella-${currentTilingDef?.name || tilingState.currentTiling}-${timestamp}`;

    if (format === 'svg') {
      // For SVG export, create vector version
      await exportAsSVG(filename, width, height);
    } else {
      // Create a new canvas at the specified dimensions
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = width;
      exportCanvas.height = height;
      const exportCtx = exportCanvas.getContext('2d');
      if (!exportCtx) return;

      // Render the tiling at the export dimensions and wait for completion
      await renderTilingForExport(exportCtx, width, height);

      // Download the image
      const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      const link = document.createElement('a');
      link.download = `${filename}.${format}`;
      link.href = exportCanvas.toDataURL(mimeType, quality);
      link.click();
    }
  };

  const renderTilingForExport = async (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Import the TilingRenderer class to render at custom dimensions
    const { TilingRenderer } = await import('@/lib/tiling-algorithms');
    const renderer = new TilingRenderer(ctx, width, height);
    renderer.renderTiling(
      tilingState.currentTiling,
      {
        tileSize: tilingState.tileSize,
        zoomLevel: tilingState.zoomLevel,
        panX: tilingState.panX,
        panY: tilingState.panY,
        rotation: tilingState.rotation,
        colorScheme: tilingState.colorScheme,
        showGridLines: tilingState.showGridLines,
        patternParams: tilingState.patternParams
      }
    );
  };

  const exportAsSVG = async (filename: string, width: number, height: number) => {
    // Create SVG representation of the current tiling
    const svgNamespace = 'http://www.w3.org/2000/svg';
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('width', width.toString());
    svg.setAttribute('height', height.toString());
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('xmlns', svgNamespace);

    // Add a white background
    const background = document.createElementNS(svgNamespace, 'rect');
    background.setAttribute('width', '100%');
    background.setAttribute('height', '100%');
    background.setAttribute('fill', 'white');
    svg.appendChild(background);

    // Create a temporary canvas for the SVG export
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      await renderTilingForExport(tempCtx, width, height);
      
      // Embed the rendered canvas as an image in the SVG
      const image = document.createElementNS(svgNamespace, 'image');
      image.setAttribute('width', width.toString());
      image.setAttribute('height', height.toString());
      image.setAttribute('href', tempCanvas.toDataURL('image/png'));
      svg.appendChild(image);
    }

    // Convert SVG to string and download
    const svgString = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.download = `${filename}.svg`;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleResetView = () => {
    updateTilingState({
      zoomLevel: 1.0,
      panX: 0,
      panY: 0,
      rotation: 0
    });
  };

  const handleRegenerate = () => {
    // Force re-render by updating a dummy state
    updateTilingState({ isLoading: true });
    setTimeout(() => {
      updateTilingState({ isLoading: false });
    }, 100);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const currentTilingDef = TILING_DEFINITIONS.find(t => t.id === tilingState.currentTiling);

  return (
    <div className="tessella-app min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header 
        className="tessella-header shadow-sm border-b border-gray-200 z-50 relative overflow-hidden flex-shrink-0"
        style={{
          backgroundImage: `url(${tessellationBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm"></div>
        <div className="tessella-header-content max-w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex justify-between items-center h-16">
            <div className="tessella-logo flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSidebar}
                className="sidebar-toggle-btn text-gray-500 hover:text-primary-material p-2"
                title={sidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
              >
                {sidebarCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
              </Button>
              <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
                <img 
                  src={tessellaLogo} 
                  alt="Tessella Logo" 
                  className="w-8 h-8 object-contain"
                />
              </div>
              <h1 className="text-xl font-medium text-gray-900">Tessella</h1>
            </div>
            <div className="tessella-header-actions flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-primary-material"
              >
                <HelpCircle className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-500 hover:text-primary-material"
              >
                <Settings className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="tessella-layout flex flex-1">
        {/* Sidebar */}
        <aside 
          className={`tessella-sidebar bg-red-100 shadow-sm border-r border-red-300 flex flex-col transition-all duration-300 ease-in-out ${
            sidebarCollapsed 
              ? 'w-0 overflow-hidden opacity-0' 
              : 'w-64 sm:w-72 lg:w-80 overflow-y-auto opacity-100'
          }`} 
          style={{ height: 'calc(100vh - 4rem)', minWidth: sidebarCollapsed ? '0' : '16rem' }}
        >
          {/* Test element to verify updates */}
          <div className="bg-yellow-400 text-black p-2 text-center font-bold">
            🔧 TESTING UPDATE - Can you see this yellow banner?
          </div>
          <div className="tessella-tiling-selector">
            <TilingSidebar
              currentTiling={tilingState.currentTiling}
              onTilingSelect={handleTilingSelect}
            />
          </div>
          
          <div className="tessella-pattern-controls">
            <PatternControls
              tilingState={tilingState}
              onStateChange={updateTilingState}
            />
          </div>
          
          <div className="tessella-tiling-controls">
            <TilingControls
              tilingState={tilingState}
              onStateChange={updateTilingState}
              onExportImage={handleExportImage}
              onResetView={handleResetView}
              onRegenerate={handleRegenerate}
            />
          </div>
        </aside>

        {/* Main Content */}
        <main className="tessella-main flex-1 flex flex-col" style={{ height: 'calc(100vh - 4rem)' }}>
          {/* Toolbar */}
          <div className="tessella-toolbar bg-white border-b border-gray-200 p-4 flex items-center justify-between">
            <div className="tessella-tiling-info flex items-center space-x-4">
              <h2 className="text-lg font-medium text-gray-900">
                {currentTilingDef?.name || 'Unknown Tiling'}
              </h2>
              <div className="text-sm text-gray-500">
                Vertex Configuration: {currentTilingDef?.notation || 'N/A'}
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {tilingState.isLoading && (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin w-4 h-4 border-2 border-primary-material border-t-transparent rounded-full"></div>
                  <span className="text-sm text-gray-600">Generating...</span>
                </div>
              )}
              
              <div className="text-sm text-gray-500">
                <span className="font-mono">Scale: {Math.round(tilingState.zoomLevel * 100)}%</span>
              </div>
              
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-xs text-gray-500">Ready</span>
              </div>
            </div>
          </div>

          {/* Canvas */}
          <div className="tessella-canvas-wrapper flex-1 flex flex-col">
            <TilingCanvas
              tilingState={tilingState}
              onStateChange={updateTilingState}
              onCanvasStateChange={handleCanvasStateChange}
            />
          </div>
        </main>
      </div>

      {/* Canvas Status Bar - Responsive positioning and layout */}
      <div 
        className={`canvas-status-bar fixed bottom-4 z-50 pointer-events-none right-0 justify-center flex px-4 transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'left-0' : 'left-64 sm:left-72 lg:left-80'
        }`}
      >
        <div className="status-bar-content bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-gray-200 p-3 pointer-events-auto">
          <div className="status-bar-inner flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 lg:gap-6 text-sm">
            {/* Top row / Left section on larger screens */}
            <div className="status-primary-section flex flex-wrap items-center gap-4 lg:gap-6">
              <span className="coordinates-display text-gray-600 flex items-center">
                <MousePointer className="h-3 w-3 mr-1.5" />
                <span className="coordinate-values font-mono">x: {mousePos.x}, y: {mousePos.y}</span>
              </span>
              <span className="scale-display text-gray-600 flex items-center">
                <span className="mr-1">Scale:</span>
                <span className="scale-value font-mono">{Math.round(tilingState.zoomLevel * 100)}%</span>
              </span>
            </div>
            
            {/* Bottom row / Right section on larger screens */}
            <div className="status-secondary-section flex flex-wrap items-center gap-4 lg:gap-6">
              <span className="render-time-display text-gray-600 flex items-center">
                <span className="mr-1">Render:</span>
                <span className="render-time-value font-mono">{Math.round(canvasState.renderTime)}ms</span>
              </span>
              <span className="fps-display text-gray-600 flex items-center">
                <span className={`fps-indicator w-2 h-2 rounded-full mr-1.5 ${
                  canvasState.fps === 0 ? 'bg-gray-400' : 'bg-green-500'
                }`}></span>
                <span className="fps-value font-mono">
                  {canvasState.fps === 0 ? 'Idle' : `${canvasState.fps} FPS`}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleFullscreen}
                className="fullscreen-btn text-primary hover:text-primary-dark flex-shrink-0"
                title="Toggle Fullscreen"
              >
                <Maximize className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </div>
  );
}
