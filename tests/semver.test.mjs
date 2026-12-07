import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';

import { compareSemver } from '../src/lib/semver.ts';

describe('semver', () => {
	it('compares major, minor, and patch versions accurately', () => {
		assert.equal(compareSemver('1.7.0', '1.7.0'), 0);
		assert.ok(compareSemver('1.7.1', '1.7.0') > 0);
		assert.ok(compareSemver('1.10.0', '1.9.9') > 0);
		assert.ok(compareSemver('2.0.0', '1.99.99') > 0);
		assert.ok(compareSemver('1.4.0', '1.7.0') < 0);
	});

	it('normalizes v-prefix, whitespace, prerelease tags, and short versions', () => {
		assert.equal(compareSemver(' v1.7.0 ', '1.7.0'), 0);
		assert.equal(compareSemver('1.7', '1.7.0'), 0);
		assert.equal(compareSemver('1.7.0-beta.1', '1.7.0'), 0);
		assert.ok(compareSemver('V2.1', '1.9.5') > 0);
	});

	it('derives updater FALLBACK_VERSION and FALLBACK_ID directly from manifest.json', () => {
		const manifest = JSON.parse(
			fs.readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'),
		);
		const updaterSource = fs.readFileSync(
			new URL('../src/lib/updater.ts', import.meta.url),
			'utf8',
		);

		assert.ok(typeof manifest.version === 'string' && manifest.version.length > 0);
		assert.ok(typeof manifest.id === 'string' && manifest.id.length > 0);
		assert.match(updaterSource, /import manifest from ['"]\.\.\/\.\.\/manifest\.json['"]/);
		assert.match(updaterSource, /const FALLBACK_ID\s*=\s*manifest\.id;/);
		assert.match(updaterSource, /const FALLBACK_VERSION\s*=\s*manifest\.version;/);
	});

	it('keeps README and SVG version badges synced with manifest.json', () => {
		const manifest = JSON.parse(
			fs.readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'),
		);
		const expectedTag = `v${manifest.version}`;

		const heroSvg = fs.readFileSync(new URL('../assets/hero.svg', import.meta.url), 'utf8');
		const versionBadgeSvg = fs.readFileSync(
			new URL('../assets/badges/version.svg', import.meta.url),
			'utf8',
		);
		const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');

		assert.ok(
			heroSvg.includes(`>${expectedTag}  ·  Discord iOS`),
			`assets/hero.svg is out of sync with ${expectedTag}; run "npm run sync:version"`,
		);
		assert.ok(
			versionBadgeSvg.includes(`>${expectedTag}</text>`),
			`assets/badges/version.svg is out of sync with ${expectedTag}; run "npm run sync:version"`,
		);
		assert.ok(
			readme.includes(`alt="${expectedTag}"`),
			`README.md badge alt is out of sync with ${expectedTag}; run "npm run sync:version"`,
		);
	});
});
