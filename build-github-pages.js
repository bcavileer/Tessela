#!/usr/bin/env node

import { build } from 'vite';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const GITHUB_PAGES_BASE = '/tessella/';

console.log('🚀 Building Tessella for GitHub Pages...');

try {
  // Build the application with GitHub Pages base path
  await build({
    base: GITHUB_PAGES_BASE,
    build: {
      outDir: './github-pages',
      emptyOutDir: true,
    },
    resolve: {
      alias: {
        "@": path.resolve(process.cwd(), "client", "src"),
        "@shared": path.resolve(process.cwd(), "shared"),
        "@assets": path.resolve(process.cwd(), "attached_assets"),
      },
    },
    root: path.resolve(process.cwd(), "client"),
    define: {
      // Remove server dependencies for static build
      'process.env.NODE_ENV': '"production"',
    },
  });

  // Create .nojekyll file to prevent GitHub Pages from ignoring files with underscores
  fs.writeFileSync('./github-pages/.nojekyll', '');

  // Create a custom 404.html for SPA routing
  const indexHtml = fs.readFileSync('./github-pages/index.html', 'utf8');
  fs.writeFileSync('./github-pages/404.html', indexHtml);

  console.log('✅ Build completed successfully!');
  console.log('📁 Files are ready in ./github-pages directory');
  console.log('🌐 Deploy these files to GitHub Pages with base path:', GITHUB_PAGES_BASE);
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}