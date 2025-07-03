import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Download, Image, FileImage, Code } from 'lucide-react';

interface ExportDialogProps {
  onExport: (format: 'png' | 'jpg' | 'svg', quality?: number) => void;
  children: React.ReactNode;
}

export function ExportDialog({ onExport, children }: ExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [format, setFormat] = useState<'png' | 'jpg' | 'svg'>('png');
  const [quality, setQuality] = useState([0.9]);

  const handleExport = () => {
    onExport(format, quality[0]);
    setIsOpen(false);
  };

  const getFormatIcon = (fmt: string) => {
    switch (fmt) {
      case 'png': return <Image className="h-4 w-4" />;
      case 'jpg': return <FileImage className="h-4 w-4" />;
      case 'svg': return <Code className="h-4 w-4" />;
      default: return <Image className="h-4 w-4" />;
    }
  };

  const getFormatDescription = (fmt: string) => {
    switch (fmt) {
      case 'png': return 'High quality with transparency support';
      case 'jpg': return 'Smaller file size, good for sharing';
      case 'svg': return 'Vector format, scalable for any size';
      default: return '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="export-dialog sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="export-dialog-title flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Export Pattern</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="export-dialog-content space-y-6 py-4">
          {/* Format Selection */}
          <div className="export-format-section space-y-3">
            <Label className="export-format-label text-sm font-medium">Export Format</Label>
            <Select value={format} onValueChange={(value: 'png' | 'jpg' | 'svg') => setFormat(value)}>
              <SelectTrigger className="export-format-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="export-format-options">
                <SelectItem value="png" className="export-option-png">
                  <div className="flex items-center space-x-2">
                    {getFormatIcon('png')}
                    <div className="flex flex-col">
                      <span className="font-medium">PNG</span>
                      <span className="text-xs text-gray-500">High quality with transparency</span>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="jpg" className="export-option-jpg">
                  <div className="flex items-center space-x-2">
                    {getFormatIcon('jpg')}
                    <div className="flex flex-col">
                      <span className="font-medium">JPEG</span>
                      <span className="text-xs text-gray-500">Smaller file size, good for sharing</span>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="svg" className="export-option-svg">
                  <div className="flex items-center space-x-2">
                    {getFormatIcon('svg')}
                    <div className="flex flex-col">
                      <span className="font-medium">SVG</span>
                      <span className="text-xs text-gray-500">Vector format, scalable</span>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="export-format-description text-xs text-gray-600">
              {getFormatDescription(format)}
            </p>
          </div>

          {/* Quality Slider (only for raster formats) */}
          {format !== 'svg' && (
            <div className="export-quality-section space-y-3">
              <div className="flex items-center justify-between">
                <Label className="export-quality-label text-sm font-medium">Quality</Label>
                <span className="export-quality-value text-sm text-gray-600">
                  {Math.round(quality[0] * 100)}%
                </span>
              </div>
              <Slider
                value={quality}
                onValueChange={setQuality}
                max={1}
                min={0.1}
                step={0.1}
                className="export-quality-slider"
              />
              <p className="export-quality-description text-xs text-gray-600">
                Higher quality means larger file size
              </p>
            </div>
          )}

          {/* Export Actions */}
          <div className="export-actions flex space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="export-cancel-btn flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleExport}
              className="export-download-btn flex-1 bg-primary hover:bg-primary/90"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}