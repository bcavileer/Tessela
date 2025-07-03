import { TilingType, TilingDefinition } from '@/types/tiling';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import {
  Grid3X3,
  Triangle,
  Hexagon,
  Square,
  Pentagon,
  Star,
  Sparkles,
  Grid2X2,
  X
} from 'lucide-react';

const TILING_DEFINITIONS: TilingDefinition[] = [
  {
    id: 'square',
    name: 'Square Tiling',
    notation: '4.4.4.4',
    type: 'Regular',
    periodic: true,
    symmetryGroup: 'p4m',
    description: 'The square tiling is the simplest regular tiling of the plane by squares. Each vertex is surrounded by four squares.',
    icon: 'grid_view'
  },
  {
    id: 'triangular',
    name: 'Triangular Tiling',
    notation: '3.3.3.3.3.3',
    type: 'Regular',
    periodic: true,
    symmetryGroup: 'p6m',
    description: 'The triangular tiling consists of regular triangles arranged so that six triangles meet at each vertex.',
    icon: 'change_history'
  },
  {
    id: 'hexagonal',
    name: 'Hexagonal Tiling',
    notation: '6.6.6',
    type: 'Regular',
    periodic: true,
    symmetryGroup: 'p6m',
    description: 'The hexagonal tiling is a regular tiling of the plane by hexagons. Each vertex is surrounded by three hexagons.',
    icon: 'hexagon'
  },
  {
    id: 'truncated-square',
    name: 'Truncated Square',
    notation: '4.8.8',
    type: 'Semi-Regular',
    periodic: true,
    symmetryGroup: 'p4m',
    description: 'A semi-regular tiling with squares and regular octagons, where each vertex has one square and two octagons.',
    icon: 'crop_square'
  },
  {
    id: 'trihexagonal',
    name: 'Trihexagonal',
    notation: '3.12.12',
    type: 'Semi-Regular',
    periodic: true,
    symmetryGroup: 'p6m',
    description: 'A semi-regular tiling combining triangles and dodecagons in a specific pattern.',
    icon: 'pentagon'
  },
  {
    id: 'snub-square',
    name: 'Snub Square',
    notation: '3.3.4.3.4',
    type: 'Semi-Regular',
    periodic: true,
    symmetryGroup: 'p4g',
    description: 'A semi-regular tiling with a mix of triangles and squares in a snub configuration.',
    icon: 'star'
  },
  {
    id: 'penrose',
    name: 'Penrose Tiling',
    notation: 'Aperiodic',
    type: 'Non-Periodic',
    periodic: false,
    symmetryGroup: 'D5',
    description: 'A famous aperiodic tiling discovered by Roger Penrose, exhibiting fivefold rotational symmetry.',
    icon: 'scatter_plot'
  },
  {
    id: 'ammann-beenker',
    name: 'Ammann-Beenker',
    notation: 'Octagonal',
    type: 'Non-Periodic',
    periodic: false,
    symmetryGroup: 'D8',
    description: 'An aperiodic tiling based on octagonal symmetry, discovered by Robert Ammann and F.P.M. Beenker.',
    icon: 'apps'
  }
];

const getIconComponent = (tilingId: TilingType) => {
  switch (tilingId) {
    case 'square':
      return Grid3X3;
    case 'triangular':
      return Triangle;
    case 'hexagonal':
      return Hexagon;
    case 'truncated-square':
      return Square;
    case 'trihexagonal':
      return Pentagon;
    case 'snub-square':
      return Star;
    case 'penrose':
      return Sparkles;
    case 'ammann-beenker':
      return Grid2X2;
    default:
      return Grid3X3;
  }
};

interface TilingSidebarProps {
  currentTiling: TilingType;
  onTilingSelect: (tiling: TilingType) => void;
  onToggleSidebar?: () => void;
}

export function TilingSidebar({ currentTiling, onTilingSelect, onToggleSidebar }: TilingSidebarProps) {
  const regularTilings = TILING_DEFINITIONS.filter(t => t.type === 'Regular');
  const semiRegularTilings = TILING_DEFINITIONS.filter(t => t.type === 'Semi-Regular');
  const nonPeriodicTilings = TILING_DEFINITIONS.filter(t => t.type === 'Non-Periodic');

  const renderTilingButton = (tiling: TilingDefinition) => {
    const IconComponent = getIconComponent(tiling.id);
    const isSelected = currentTiling === tiling.id;

    return (
      <Button
        key={tiling.id}
        variant="ghost"
        className={cn(
          "w-full p-2 h-auto justify-start rounded-md border transition-all duration-200",
          isSelected
            ? "border-primary-material bg-blue-50 text-primary-material"
            : "border-gray-200 hover:border-primary-material hover:bg-blue-50"
        )}
        onClick={() => onTilingSelect(tiling.id)}
      >
        <div className="flex items-center space-x-2 w-full">
          <div className={cn(
            "w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0",
            isSelected
              ? "bg-blue-100"
              : "bg-gray-100 group-hover:bg-blue-100"
          )}>
            <IconComponent className={cn(
              "h-4 w-4",
              isSelected
                ? "text-primary-material"
                : "text-gray-600 group-hover:text-primary-material"
            )} />
          </div>
          <div className="flex-1 text-left min-w-0">
            <div className="font-medium text-xs truncate">{tiling.name}</div>
            <div className="text-xs text-gray-500">{tiling.notation}</div>
          </div>
        </div>
      </Button>
    );
  };

  return (
    <div className="border-b border-gray-100">
      {/* Sidebar Toggle Button */}
      <div className="p-3 border-b border-gray-100">
        <div className="flex justify-end">
          {onToggleSidebar && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggleSidebar}
              className="text-gray-500 hover:text-gray-700 p-2"
              title="Hide Sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      
      <div className="p-3">
        <Accordion type="single" collapsible defaultValue="tiling-patterns" className="w-full">
          <AccordionItem value="tiling-patterns" className="border border-gray-200 rounded-lg">
            <AccordionTrigger className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:no-underline">
              Patterns
            </AccordionTrigger>
            <AccordionContent className="px-3 pb-3">
              <div className="space-y-4">
                {/* Regular Tilings Section */}
                <div>
                  <h3 className="text-xs font-medium text-gray-600 mb-2">Regular Tilings</h3>
                  <div className="space-y-1">
                    {regularTilings.map(renderTilingButton)}
                  </div>
                </div>

                {/* Semi-regular Tilings Section */}
                <div>
                  <h3 className="text-xs font-medium text-gray-600 mb-2">Semi-Regular Tilings</h3>
                  <div className="space-y-1">
                    {semiRegularTilings.map(renderTilingButton)}
                  </div>
                </div>

                {/* Non-periodic Tilings Section */}
                <div>
                  <h3 className="text-xs font-medium text-gray-600 mb-2">Non-Periodic Tilings</h3>
                  <div className="space-y-1">
                    {nonPeriodicTilings.map(renderTilingButton)}
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}

export { TILING_DEFINITIONS };
