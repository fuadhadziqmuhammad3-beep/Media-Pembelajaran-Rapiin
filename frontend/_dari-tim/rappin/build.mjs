// Tiap file src/pages/*.tsx -> dist/<nama>.js + dist/<nama>.css
import { build } from 'esbuild';
import { readdirSync } from 'node:fs';
const entryPoints = readdirSync('src/pages').filter(f => f.endsWith('.tsx')).map(f => 'src/pages/' + f);
await build({ entryPoints, bundle: true, minify: true, outdir: 'dist', jsx: 'automatic', loader: { '.css': 'css' } });
