import { TilingState, PatternParameters } from '@/types/tiling';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { getTiling, ParamControl } from '@/lib/tilings';

interface PatternControlsProps {
  tilingState: TilingState;
  onStateChange: (updates: Partial<TilingState>) => void;
}

export function PatternControls({ tilingState, onStateChange }: PatternControlsProps) {
  const { currentTiling, patternParams = {} } = tilingState;
  const entry = getTiling(currentTiling);

  const updatePatternParams = (updates: Partial<PatternParameters>) => {
    onStateChange({
      patternParams: { ...patternParams, ...updates }
    });
  };

  const renderControl = (control: ParamControl) => {
    if (control.kind === 'select') {
      const value = (patternParams[control.key] as string) ?? control.defaultValue;
      return (
        <div key={control.key}>
          <Label className="block text-sm font-medium text-gray-900 mb-2">
            {control.label}
          </Label>
          <Select
            value={value}
            onValueChange={(v) => updatePatternParams({ [control.key]: v })}
          >
            <SelectTrigger className="w-full" aria-label={control.label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {control.options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }
    const value = (patternParams[control.key] as number) ?? control.defaultValue;
    return (
      <div key={control.key}>
        <Label className="block text-sm font-medium text-gray-900 mb-2">
          {control.label}
        </Label>
        <Slider
          value={[value]}
          onValueChange={(v) => updatePatternParams({ [control.key]: v[0] })}
          min={control.min}
          max={control.max}
          step={control.step}
          className="w-full"
          aria-label={control.label}
        />
        <div className="text-xs text-gray-500 mt-1">{control.format(value)}</div>
      </div>
    );
  };

  return (
    <div className="p-3 border-b border-gray-100">
      <Accordion type="single" collapsible defaultValue="pattern-properties" className="w-full">
        <AccordionItem value="pattern-properties" className="border border-gray-200 rounded-lg">
          <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
            Pattern Properties
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-3">
            {entry.controls.length > 0 ? (
              <div className="space-y-4">{entry.controls.map(renderControl)}</div>
            ) : (
              <div className="text-sm text-gray-500 italic">
                {entry.name} has no adjustable parameters
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
