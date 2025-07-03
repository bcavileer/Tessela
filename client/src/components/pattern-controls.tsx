import { TilingState, TilingType, PatternParameters } from '@/types/tiling';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface PatternControlsProps {
  tilingState: TilingState;
  onStateChange: (updates: Partial<TilingState>) => void;
}

export function PatternControls({ tilingState, onStateChange }: PatternControlsProps) {
  const { currentTiling, patternParams = {} } = tilingState;

  const updatePatternParams = (updates: Partial<PatternParameters>) => {
    onStateChange({
      patternParams: { ...patternParams, ...updates }
    });
  };

  const renderTruncatedSquareControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Truncation Level
        </Label>
        <Slider
          value={[patternParams.truncationLevel || 0.3]}
          onValueChange={(value) => updatePatternParams({ truncationLevel: value[0] })}
          min={0.1}
          max={0.8}
          step={0.05}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          {Math.round((patternParams.truncationLevel || 0.3) * 100)}% corner cut
        </div>
      </div>
      
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Square to Octagon Ratio
        </Label>
        <Slider
          value={[patternParams.squareSize || 1.0]}
          onValueChange={(value) => updatePatternParams({ squareSize: value[0] })}
          min={0.5}
          max={2.0}
          step={0.1}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          Ratio: {(patternParams.squareSize || 1.0).toFixed(1)}
        </div>
      </div>
    </div>
  );

  const renderTriangularControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Triangle Type
        </Label>
        <Select 
          value={patternParams.triangleType || 'equilateral'} 
          onValueChange={(value) => updatePatternParams({ triangleType: value as any })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="equilateral">Equilateral (60°-60°-60°)</SelectItem>
            <SelectItem value="isosceles">Isosceles (90°-45°-45°)</SelectItem>
            <SelectItem value="scalene">Scalene (varied angles)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  const renderHexagonalControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Hexagon Orientation
        </Label>
        <Select 
          value={patternParams.hexOrientation || 'pointy'} 
          onValueChange={(value) => updatePatternParams({ hexOrientation: value as any })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pointy">Pointy Top</SelectItem>
            <SelectItem value="flat">Flat Top</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  const renderPenroseControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Penrose Type
        </Label>
        <Select 
          value={patternParams.penroseType || 'P3'} 
          onValueChange={(value) => updatePatternParams({ penroseType: value as any })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="P1">P1 (Pentagonal)</SelectItem>
            <SelectItem value="P2">P2 (Kite & Dart)</SelectItem>
            <SelectItem value="P3">P3 (Rhombi)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Substitution Iterations
        </Label>
        <Slider
          value={[patternParams.iterations || 4]}
          onValueChange={(value) => updatePatternParams({ iterations: value[0] })}
          min={1}
          max={6}
          step={1}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          {patternParams.iterations || 4} iterations
        </div>
      </div>
    </div>
  );

  const renderAmmannBeenkerControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Octagon to Square Ratio
        </Label>
        <Slider
          value={[patternParams.octagonRatio || 1.0]}
          onValueChange={(value) => updatePatternParams({ octagonRatio: value[0] })}
          min={0.5}
          max={2.0}
          step={0.1}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          Ratio: {(patternParams.octagonRatio || 1.0).toFixed(1)}
        </div>
      </div>
    </div>
  );

  const renderSnubSquareControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Snub Angle
        </Label>
        <Slider
          value={[patternParams.snubAngle || 15]}
          onValueChange={(value) => updatePatternParams({ snubAngle: value[0] })}
          min={0}
          max={45}
          step={5}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          {patternParams.snubAngle || 15}° rotation
        </div>
      </div>
    </div>
  );

  const renderTrihexagonalControls = () => (
    <div className="space-y-4">
      <div>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          Dodecagon Size
        </Label>
        <Slider
          value={[patternParams.dodecagonSize || 1.0]}
          onValueChange={(value) => updatePatternParams({ dodecagonSize: value[0] })}
          min={0.5}
          max={2.0}
          step={0.1}
          className="w-full"
        />
        <div className="text-xs text-gray-500 mt-1">
          Size factor: {(patternParams.dodecagonSize || 1.0).toFixed(1)}
        </div>
      </div>
    </div>
  );

  const getPatternControls = () => {
    switch (currentTiling) {
      case 'truncated-square':
        return renderTruncatedSquareControls();
      case 'triangular':
        return renderTriangularControls();
      case 'hexagonal':
        return renderHexagonalControls();
      case 'penrose':
        return renderPenroseControls();
      case 'ammann-beenker':
        return renderAmmannBeenkerControls();
      case 'snub-square':
        return renderSnubSquareControls();
      case 'trihexagonal':
        return renderTrihexagonalControls();
      case 'square':
        return (
          <div className="text-sm text-gray-500 italic">
            Square tiling has no adjustable parameters
          </div>
        );
      default:
        return null;
    }
  };

  const patternControls = getPatternControls();

  if (!patternControls) {
    return null;
  }

  return (
    <div className="p-4 border-b border-gray-100">
      {/* Pattern Controls - Collapsible */}
      <Accordion type="single" defaultValue="pattern-properties" className="w-full">
        <AccordionItem value="pattern-properties" className="border border-gray-200 rounded-lg">
          <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
            Pattern Properties
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-3">
            {patternControls}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}