import { useState } from 'react';
import { TilingCanvas } from '@/components/tiling-canvas';
import { TilingSidebar, TILING_DEFINITIONS } from '@/components/tiling-sidebar';
import { TilingControls } from '@/components/tiling-controls';
import { PatternControls } from '@/components/pattern-controls';
import { TilingState, TilingType } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { Grid3X3, HelpCircle, Settings } from 'lucide-react';
import tessellationBg from '@assets/tessela_header-min_1751503903193.png';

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

  const updateTilingState = (updates: Partial<TilingState>) => {
    setTilingState(prev => ({ ...prev, ...updates }));
  };

  const handleTilingSelect = (tiling: TilingType) => {
    updateTilingState({ currentTiling: tiling });
  };

  const handleExportImage = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `${tilingState.currentTiling}-tiling.png`;
    link.href = canvas.toDataURL();
    link.click();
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

  const currentTilingDef = TILING_DEFINITIONS.find(t => t.id === tilingState.currentTiling);

  return (
    <div className="tessella-app min-h-screen bg-gray-50">
      {/* Header */}
      <header 
        className="tessella-header shadow-sm border-b border-gray-200 sticky top-0 z-50 relative overflow-hidden"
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
              <div className="w-8 h-8 bg-primary-material rounded-lg flex items-center justify-center">
                <Grid3X3 className="text-white h-5 w-5" />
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

      <div className="tessella-layout flex min-h-screen">
        {/* Sidebar */}
        <aside className="tessella-sidebar w-80 bg-white shadow-sm border-r border-gray-200 flex flex-col">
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
        <main className="tessella-main flex-1 flex flex-col">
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
          <div className="tessella-canvas-wrapper flex-1">
            <TilingCanvas
              tilingState={tilingState}
              onStateChange={updateTilingState}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
