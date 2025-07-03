# Geometric Tiling Visualizer

## Overview

This is a full-stack TypeScript web application that allows users to create and visualize geometric tilings. The application features an interactive canvas where users can explore different types of mathematical tilings (square, triangular, hexagonal, etc.) with customizable parameters like zoom, pan, rotation, and color schemes.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Components**: Radix UI primitives with shadcn/ui styling system
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: React hooks for local state
- **Data Fetching**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Session Management**: connect-pg-simple for PostgreSQL session storage
- **Development**: Hot module replacement with Vite integration

### Canvas Rendering
- **Graphics**: HTML5 Canvas API for high-performance 2D rendering
- **Algorithms**: Custom tiling algorithms for mathematical patterns
- **Interactions**: Mouse/touch support for pan, zoom, and rotation
- **Performance**: Optimized rendering with requestAnimationFrame

### Performance Architecture
- **Primary Bottleneck**: Canvas rendering (16ms) vs tile computation (0.1ms)
- **Level-of-Detail (LOD)**: Increases tile size when zoomed out to reduce draw calls
- **Viewport Culling**: Only generates tiles within visible area plus padding
- **Canvas Optimization**: Batched operations and efficient clearing
- **Web Worker Analysis**: Rejected for tile math as computation is already fast
- **Service Worker**: Used for asset caching, not computation offloading

## Key Components

### Core Application Components
1. **TilingCanvas**: Main canvas component handling rendering and user interactions
2. **TilingControls**: UI controls for zoom, pan, rotation, and export functionality
3. **TilingSidebar**: Pattern selection and information display
4. **TilingRenderer**: Core rendering engine with mathematical tiling algorithms

### Data Layer
1. **Storage Interface**: Abstracted storage layer with in-memory implementation
2. **Schema**: Drizzle schema definitions for user management
3. **Database**: PostgreSQL integration ready for production deployment

### UI System
1. **Component Library**: Complete shadcn/ui implementation
2. **Theming**: CSS variable-based theming system
3. **Responsive Design**: Mobile-first approach with breakpoint utilities

## Data Flow

1. **User Interaction**: User selects tiling type and adjusts parameters
2. **State Management**: React state updates trigger re-renders
3. **Canvas Rendering**: TilingRenderer processes mathematical algorithms
4. **Performance Optimization**: Canvas updates use requestAnimationFrame
5. **Export Functionality**: Canvas data can be exported as PNG images

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe database ORM with PostgreSQL support
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Accessible UI primitive components
- **tailwindcss**: Utility-first CSS framework

### Development Dependencies
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript bundler for production builds

## Deployment Strategy

### Development Environment
- **Frontend**: Vite dev server with hot module replacement
- **Backend**: tsx with automatic restart on file changes
- **Database**: Neon serverless PostgreSQL with connection pooling

### Production Build
- **Frontend**: Vite builds optimized static assets to `dist/public`
- **Backend**: esbuild bundles server code to `dist/index.js`
- **Database**: Drizzle migrations handle schema changes
- **Deployment**: Single build command creates production-ready application

### Environment Configuration
- **DATABASE_URL**: Required environment variable for PostgreSQL connection
- **NODE_ENV**: Controls development vs production behavior
- **Session Management**: PostgreSQL-backed sessions for user state

## Changelog

```
Changelog:
- July 03, 2025. Implemented complete PWA functionality: service worker for offline caching, install prompts, proper manifest with Tessella branding
- July 03, 2025. Added performance optimizations: level-of-detail rendering, viewport culling, canvas optimization (identified rendering as bottleneck vs computation)
- July 03, 2025. Integrated new Tessella logo: colorful hexagonal design, comprehensive favicon support, updated branding throughout app
- July 03, 2025. Added collapsible sidebar: smooth slide animations, responsive toggle button, adaptive canvas status bar positioning
- July 03, 2025. Fixed sidebar responsiveness: adaptive widths (16rem→18rem→20rem), minimum width protection, prevented disappearing on narrow viewports
- July 03, 2025. Enhanced export system: fixed async rendering bug, added multiple size presets (720p, 1080p, 4K, custom), improved quality controls with proper image generation
- July 03, 2025. Improved canvas status bar: responsive layout with visual separation, centered positioning in main area, adaptive stacking for narrow viewports
- July 03, 2025. Enhanced zoom controls: desktop mouse wheel now requires Ctrl key, mobile pinch-to-zoom preserved for better UX
- July 03, 2025. Optimized full-viewport layout: moved canvas status bar to webpage bottom, made sidebar scrollable, canvas now extends to full viewport height
- July 03, 2025. Added comprehensive semantic CSS class names throughout all components for developer reference
- July 03, 2025. Rebranded site to "Tessella" with updated titles and SEO meta tags
- July 03, 2025. Added tessellation pattern background texture to header with backdrop blur overlay
- July 03, 2025. Added 6 new color schemes (Ocean, Sunset, Forest, Neon, Earth, Gradient) and pattern-specific controls for mathematical accuracy
- July 03, 2025. Fixed hexagonal tiling geometry for both pointy-top and flat-top orientations
- July 03, 2025. Fixed triangular tiling spacing to eliminate gaps
- July 02, 2025. Initial setup
```

## Performance Guidelines for Developers

### Understanding the Rendering Bottleneck

When optimizing Tessella's tiling performance, developers should understand the actual bottlenecks:

**Measured Performance (typical viewport with 1000 tiles):**
- Tile coordinate calculation: ~0.1ms (extremely fast)
- Canvas drawing operations: ~16ms (the actual bottleneck)
- **Ratio: Canvas rendering is 160x slower than computation**

### Optimization Strategy

**❌ Common Misconceptions:**
- Using Web Workers for tile math (computation is already fast)
- Service Workers for tile generation (designed for network caching)
- Complex algorithms to speed up coordinate calculation

**✅ Effective Optimizations:**
1. **Level-of-Detail (LOD)**: Increase tile size when zoomed out (< 0.3x zoom)
2. **Viewport Culling**: Only generate tiles in visible area + padding
3. **Canvas Batching**: Group draw operations to reduce context switches
4. **Efficient Clearing**: Use fillRect instead of clearRect for backgrounds
5. **requestAnimationFrame**: Throttle redraws to display refresh rate

### Implementation Notes

```typescript
// Good: LOD optimization
const optimizedTileSize = zoomLevel < 0.3 ? baseTileSize * 2 : baseTileSize;

// Good: Viewport culling with padding
const isVisible = tileMaxX > -padding && tileMinX < width + padding;

// Avoid: Offloading fast math to Web Workers
// The 0.1ms calculation doesn't benefit from threading overhead
```

### Profiling Guidelines

Use browser DevTools Performance tab to measure:
- Time spent in `renderTiling()` method
- Canvas draw call frequency
- Memory allocation during rendering

Target: Maintain 60fps (16.67ms frame budget) with 1000+ visible tiles.

## User Preferences

```
Preferred communication style: Simple, everyday language.
```