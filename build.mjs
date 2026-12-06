import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const outDir = path.resolve('dist');
fs.mkdirSync(outDir, { recursive: true });

const entryPoint = fs.existsSync('src/index.tsx') ? 'src/index.tsx' : 'src/index.ts';

await esbuild.build({
  entryPoints: [entryPoint],
  bundle: true,
  minify: false,
  format: 'cjs',
  target: 'es2020',
  outfile: path.join(outDir, 'index.js'),
  external: ['react', 'react-native']
});

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
manifest.main = 'index.js';
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

console.log('Built dist/index.js and dist/manifest.json successfully');