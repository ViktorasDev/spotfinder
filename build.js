import * as esbuild from 'esbuild';
import { cpSync, mkdirSync } from 'fs';
import { join } from 'path';

const isWatch = process.argv.includes('--watch');
const outDir = 'build';

mkdirSync(outDir, { recursive: true });

const staticAssets = [
  { src: 'manifest.json', dest: join(outDir, 'manifest.json') },
  { src: 'background.js', dest: join(outDir, 'background.js') },
  { src: 'content.css', dest: join(outDir, 'content.css') },
  { src: 'icons', dest: join(outDir, 'icons') },
];

function copyStatic() {
  for (const { src, dest } of staticAssets) {
    cpSync(src, dest, { recursive: true });
  }
}

const buildOptions = {
  entryPoints: ['src/main.js'],
  bundle: true,
  outfile: join(outDir, 'content.js'),
  format: 'iife',
  target: ['chrome90'],
  banner: {
    js: `// SpotFinder - Spotlight-style Find Extension\n// Built: ${new Date().toISOString()}\n`
  },
  minify: !isWatch,
  sourcemap: isWatch ? 'inline' : false,
  logLevel: 'info',
};

async function build() {
  copyStatic();
  try {
    if (isWatch) {
      const ctx = await esbuild.context(buildOptions);
      await ctx.watch();
      console.log(`Watching… load chrome://extensions → Load unpacked → ${outDir}/`);
    } else {
      await esbuild.build(buildOptions);
      console.log(`Build complete → load chrome://extensions → Load unpacked → ${outDir}/`);
    }
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

build();
