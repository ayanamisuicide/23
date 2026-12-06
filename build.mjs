import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const outDir = path.resolve('dist');
fs.mkdirSync(outDir, { recursive: true });

const entryPoint = ['src/index.tsx', 'src/index.ts', 'src/index.tsc'].find((file) =>
  fs.existsSync(file)
);

if (!entryPoint) {
  throw new Error('No source entry file found in src/');
}

await esbuild.build({
  entryPoints: [entryPoint],
  bundle: true,
  minify: false,
  format: 'cjs',
  target: 'es2020',
  loader: { '.tsc': 'ts' },
  outfile: path.join(outDir, 'index.js'),
  external: ['react', 'react-native']
});

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
manifest.main = 'index.js';
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

console.log('Built dist/index.js and dist/manifest.json successfully');