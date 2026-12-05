import { MotionSettings } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Pause, Play } from 'lucide-react';

interface AnimationControlsProps {
  motion: MotionSettings;
  playing: boolean;
  onChange: (changes: Partial<MotionSettings>) => void;
  onPlayingChange: (playing: boolean) => void;
}

export function AnimationControls({ motion, playing, onChange, onPlayingChange }: AnimationControlsProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Checkbox id="animate-rotation" checked={motion.rotate} onCheckedChange={(checked) => onChange({ rotate: checked === true })} />
        <Label htmlFor="animate-rotation" className="cursor-pointer">Rotate pattern</Label>
      </div>
      <div>
        <Label className="mb-2 block text-sm">Color animation</Label>
        <Select value={motion.colors} onValueChange={(colors: MotionSettings['colors']) => onChange({ colors })}>
          <SelectTrigger aria-label="Color animation" className="h-auto min-h-10 px-[8px] [&>span]:min-w-0 [&>span]:line-clamp-none [&>span]:break-words [&>span]:text-left [&>svg]:shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="off">Off</SelectItem>
            <SelectItem value="sync">Synchronized</SelectItem>
            <SelectItem value="staggered">Fiber-optic</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="mb-2 block text-sm">Speed: {motion.speed.toFixed(1)}×</Label>
        <Slider aria-label="Animation speed" min={0.1} max={3} step={0.1} value={[motion.speed]} onValueChange={([speed]) => onChange({ speed })} />
      </div>
      <div>
        <Label className="mb-2 block text-sm">Phase: {Math.round(motion.phase * 100)}%</Label>
        <Slider aria-label="Animation phase" min={0} max={1} step={0.01} value={[motion.phase]} onValueChange={([phase]) => onChange({ phase })} />
      </div>
      <Button type="button" className="w-full" variant="outline"
        disabled={!motion.rotate && motion.colors === 'off'} onClick={() => onPlayingChange(!playing)}>
        {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
        {playing ? 'Pause animation' : 'Play animation'}
      </Button>
      <p className="text-xs text-gray-500">Animation starts only when you press Play. Shared links open paused.</p>
    </div>
  );
}
