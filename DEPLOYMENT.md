# GitHub Pages Deployment Guide for Tessella

This guide explains how to deploy the Tessella mathematical tiling visualizer to GitHub Pages.

## Quick Start

1. **Copy the built files**: Upload the contents of the `docs/` directory to your GitHub repository
2. **Enable GitHub Pages**: Go to your repository Settings → Pages → Source → Deploy from branch → `main` → `/docs`
3. **Access your site**: Your app will be available at `https://[username].github.io/[repository-name]/`

## What's Included

The `docs/` directory contains a complete, standalone version of Tessella:

- `index.html` - Complete application with inlined CSS and JavaScript
- `favicon.ico` - Site icon
- `.nojekyll` - Prevents Jekyll processing
- `README.md` - Documentation for the deployed version

## Repository Structure for GitHub Pages

```
your-repository/
├── docs/                  # GitHub Pages source
│   ├── index.html        # Main application
│   ├── favicon.ico       # Site icon
│   ├── .nojekyll        # GitHub Pages config
│   └── README.md        # Deployment docs
├── DEPLOYMENT.md         # This file
└── [other project files]
```

## Features Included in Static Build

✅ **Core Functionality:**
- All 5 tiling patterns (Square, Triangular, Hexagonal, Truncated Square, Penrose)
- Interactive controls (zoom, pan, rotate, tile size)
- 6 color schemes (Default, Rainbow, Monochrome, Ocean, Sunset, Neon)
- Centered rotation (fixed transformation order)
- Canvas export to PNG
- Mobile-friendly touch controls

✅ **Performance Optimizations:**
- Efficient Canvas 2D rendering
- Viewport culling for large patterns
- Smooth 60 FPS interactions
- Responsive design

## Differences from Full Version

The GitHub Pages version is a simplified standalone build:

- **No Backend**: Runs entirely in the browser
- **No WebGL**: Uses Canvas 2D for compatibility
- **No PWA Features**: No service worker or offline support
- **Simplified Patterns**: Some complex tiling algorithms are simplified

## Customization

To modify the GitHub Pages deployment:

1. Edit `docs/index.html` directly
2. Adjust colors, patterns, or controls in the embedded JavaScript
3. Commit and push changes to trigger automatic deployment

## Alternative Base Paths

If deploying to a custom domain or subdirectory, update the base path references in `index.html`.

## Browser Compatibility

The standalone version works in all modern browsers:
- Chrome/Edge/Safari: Full functionality
- Firefox: Full functionality  
- Mobile browsers: Touch controls enabled
- Older browsers: Graceful degradation

## Performance Notes

For optimal performance:
- Use Chrome or Safari for best Canvas 2D performance
- Reduce tile size when zoomed out to maintain 60 FPS
- Limit canvas size on older devices

## Support

For issues with the full version, refer to the main project documentation.
For GitHub Pages specific issues, check that:
- Repository is public or has GitHub Pro for private Pages
- Pages source is set to `/docs` folder
- `.nojekyll` file is present to bypass Jekyll processing