import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
const version = String(manifest.version ?? '').trim();

if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
	console.error(`Invalid manifest.json version: "${version}"`);
	process.exit(1);
}

const tag = `v${version}`;

const targets = [
	{
		file: 'assets/hero.svg',
		pattern: /(>v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(\s+·\s+Discord iOS)/g,
		replacement: `$1${version}$2`,
	},
	{
		file: 'assets/badges/version.svg',
		pattern: /(>v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(<\/text>)/g,
		replacement: `$1${version}$2`,
	},
	{
		file: 'README.md',
		pattern: /(assets\/badges\/version\.svg"[^>]*\balt=")v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(")/g,
		replacement: `$1${tag}$2`,
	},
];

let outOfSync = 0;

for (const target of targets) {
	const absPath = path.join(rootDir, target.file);
	const current = fs.readFileSync(absPath, 'utf8');
	const next = current.replace(target.pattern, target.replacement);

	if (!target.pattern.test(current)) {
		console.error(`Version placeholder not found in ${target.file}`);
		process.exit(1);
	}

	if (next !== current) {
		if (checkOnly) {
			console.error(`${target.file} is out of sync with manifest.json (${tag})`);
			outOfSync++;
		} else {
			fs.writeFileSync(absPath, next, 'utf8');
			console.log(`Updated ${target.file} -> ${tag}`);
		}
	}
}

if (checkOnly) {
	if (outOfSync > 0) {
		console.error('Run "npm run sync:version" to update README and SVG assets.');
		process.exit(1);
	}
	console.log(`All README/SVG assets match manifest.json (${tag}).`);
} else {
	console.log(`Version sync complete (${tag}).`);
}
