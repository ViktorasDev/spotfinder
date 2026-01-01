/**
 * Build script for bundling SpotFinder extension
 */

import * as esbuild from 'esbuild';
import { readFileSync } from 'fs';

const isWatch = process.argv.includes('--watch');

const buildOptions = {
  entryPoints: ['src/main.js'],
  bundle: true,
  outfile: 'content.js',
  format: 'iife',
  target: ['chrome90', 'firefox88', 'safari14'],
  banner: {
    js: `// SpotFinder - Spotlight-style Find Extension\n// Built: ${new Date().toISOString()}\n`
  },
  minify: !isWatch,
  sourcemap: isWatch,
  logLevel: 'info'
};

async function build() {
  try {
    if (isWatch) {
      const ctx = await esbuild.context(buildOptions);
      await ctx.watch();
      console.log('Watching for changes...');
    } else {
      await esbuild.build(buildOptions);
      console.log('Build complete!');
    }
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

build();

