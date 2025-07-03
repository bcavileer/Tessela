import { TilingState, ColorScheme, AnimationSpeed, RenderingMode } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ExportDialog } from '@/components/export-dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RefreshCw, Download, RotateCcw, Minus, Plus } from 'lucide-react';

interface ExportOptions {
  format: 'png' | 'jpg' | 'svg';
  quality?: number;
  width: number;
  height: number;
}

interface TilingControlsProps {
  tilingState: TilingState;
  onStateChange: (updates: Partial<TilingState>) => void;
  onExportImage: (options: ExportOptions) => void;
  onResetView: () => void;
  onRegenerate: () => void;
}

export function TilingControls({
  tilingState,
  onStateChange,
  onExportImage,
  onResetView,
  onRegenerate
}: TilingControlsProps) {
  const handleZoomChange = (value: number[]) => {
    onStateChange({ zoomLevel: value[0] });
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(0.1, tilingState.zoomLevel - 0.1);
    onStateChange({ zoomLevel: newZoom });
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(3, tilingState.zoomLevel + 0.1);
    onStateChange({ zoomLevel: newZoom });
  };

  const handleColorSchemeChange = (scheme: ColorScheme) => {
    onStateChange({ colorScheme: scheme });
  };

  const handleAnimationSpeedChange = (speed: AnimationSpeed) => {
    onStateChange({ animationSpeed: speed });
  };

  const handleGridLinesChange = (checked: boolean) => {
    onStateChange({ showGridLines: checked });
  };

  const handleTileSizeChange = (value: number[]) => {
    onStateChange({ tileSize: value[0] });
  };

  const handleRotationChange = (value: number[]) => {
    onStateChange({ rotation: value[0] });
  };

  return (
    <div className="p-3">
      <Accordion type="multiple" defaultValue={["view-controls", "appearance", "actions"]} className="w-full space-y-1">
        {/* View Controls Section */}
        <AccordionItem value="view-controls" className="border border-gray-200 rounded-lg">
          <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
            View Controls
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-3">
            <div className="space-y-4">
              {/* Zoom Control */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">Zoom Level</Label>
                <div className="flex items-center space-x-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleZoomOut}
                    className="p-2 h-8 w-8"
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <div className="flex-1">
                    <Slider
                      value={[tilingState.zoomLevel]}
                      onValueChange={handleZoomChange}
                      min={0.1}
                      max={3}
                      step={0.1}
                      className="w-full"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleZoomIn}
                    className="p-2 h-8 w-8"
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Current: {Math.round(tilingState.zoomLevel * 100)}%
                </div>
              </div>

              {/* Tile Size Control */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">Tile Size</Label>
                <Slider
                  value={[tilingState.tileSize]}
                  onValueChange={handleTileSizeChange}
                  min={10}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="text-xs text-gray-500 mt-1">
                  Size: {tilingState.tileSize}px
                </div>
              </div>

              {/* Rotation Control */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">Rotation</Label>
                <Slider
                  value={[tilingState.rotation]}
                  onValueChange={handleRotationChange}
                  min={0}
                  max={360}
                  step={15}
                  className="w-full"
                />
                <div className="text-xs text-gray-500 mt-1">
                  Angle: {tilingState.rotation}°
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Appearance Section */}
        <AccordionItem value="appearance" className="border border-gray-200 rounded-lg">
          <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
            Appearance & Rendering
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-3">
            <div className="space-y-4">
              {/* Color Scheme */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">Color Scheme</Label>
                <Select value={tilingState.colorScheme} onValueChange={handleColorSchemeChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="rainbow">Rainbow</SelectItem>
                    <SelectItem value="monochrome">Monochrome</SelectItem>
                    <SelectItem value="pastel">Pastel</SelectItem>
                    <SelectItem value="ocean">Ocean Blues</SelectItem>
                    <SelectItem value="sunset">Sunset</SelectItem>
                    <SelectItem value="forest">Forest Greens</SelectItem>
                    <SelectItem value="neon">Neon Bright</SelectItem>
                    <SelectItem value="earth">Earth Tones</SelectItem>
                    <SelectItem value="gradient">Cool to Warm</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Show Grid Lines */}
              <div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="gridlines"
                    checked={tilingState.showGridLines}
                    onCheckedChange={handleGridLinesChange}
                  />
                  <Label
                    htmlFor="gridlines"
                    className="text-sm font-medium text-gray-900 cursor-pointer"
                  >
                    Show Grid Lines
                  </Label>
                </div>
              </div>

              {/* Animation Speed */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">Animation Speed</Label>
                <Select value={tilingState.animationSpeed} onValueChange={handleAnimationSpeedChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="slow">Slow</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="fast">Fast</SelectItem>
                    <SelectItem value="instant">Instant</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Rendering Mode */}
              <div>
                <Label className="block text-sm font-medium text-gray-900 mb-2">
                  Rendering Engine
                </Label>
                <Select 
                  value={tilingState.renderingMode} 
                  onValueChange={(mode: RenderingMode) => onStateChange({ renderingMode: mode })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="canvas2d">Canvas 2D (CPU)</SelectItem>
                    <SelectItem value="webgl">WebGL (GPU)</SelectItem>
                  </SelectContent>
                </Select>
                <div className="text-xs text-gray-500 mt-1">
                  {tilingState.renderingMode === 'webgl' 
                    ? '🚀 GPU-accelerated rendering for better performance'
                    : '🖥️ Standard CPU rendering'
                  }
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Actions Section */}
        <AccordionItem value="actions" className="border border-gray-200 rounded-lg">
          <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
            Actions
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-3">
            <div className="space-y-2">
              <Button
                onClick={onRegenerate}
                className="w-full bg-primary-material hover:bg-primary-dark text-white"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Regenerate
              </Button>
              
              <ExportDialog onExport={onExportImage}>
                <Button
                  variant="outline"
                  className="w-full border-primary-material text-primary-material hover:bg-blue-50"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Image
                </Button>
              </ExportDialog>

              <Button
                onClick={onResetView}
                variant="outline"
                className="w-full"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset View
              </Button>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
