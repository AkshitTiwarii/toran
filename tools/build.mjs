// Builds the two files for people who load Toran from a CDN. Everyone else imports src directly.
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { name: packageName, version: packageVersion } = JSON.parse((await import('node:fs')).readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = { js: `/*! ${packageName} v${packageVersion} | MIT License | https://akshittiwari.cv */` };
const common = { banner, bundle: true, minify: true, target: 'es2020', legalComments: 'none', charset: 'utf8' };
await esbuild.build({ ...common, entryPoints: ['src/global.js'], format: 'iife', outfile: 'dist/toran.min.js' });
await esbuild.build({ ...common, entryPoints: ['src/index.js'], format: 'esm', outfile: 'dist/toran.esm.min.js' });
await esbuild.build({ ...common, entryPoints: ['src/calendar.js'], format: 'esm', outfile: 'dist/calendar.esm.min.js' });
for (const f of ['dist/toran.min.js', 'dist/toran.esm.min.js', 'dist/calendar.esm.min.js']) console.log(f, (statSync(f).size / 1024).toFixed(1) + ' kB', (gzipSync(readFileSync(f)).length / 1024).toFixed(1) + ' kB gzipped');
