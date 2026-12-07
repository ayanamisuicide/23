import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectSourceFiles(dir) {
	const result = [];

	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			result.push(...collectSourceFiles(fullPath));
		} else if (
			!entry.name.endsWith('.d.ts') &&
			(entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))
		) {
			result.push(fullPath);
		}
	}

	return result;
}

function extractPlaceholders(value) {
	return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

describe('i18n consistency', () => {
	const en = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'i18n', 'en-US.json'), 'utf8'));
	const ru = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'i18n', 'ru.json'), 'utf8'));
	const enKeys = Object.keys(en);
	const ruKeys = Object.keys(ru);

	it('keeps identical key sets and placeholder names between en-US and ru', () => {
		assert.deepEqual([...enKeys].sort(), [...ruKeys].sort());

		for (const key of enKeys) {
			assert.equal(typeof en[key], 'string');
			assert.equal(typeof ru[key], 'string');
			assert.ok(en[key].trim().length > 0, `Empty en-US value for ${key}`);
			assert.ok(ru[key].trim().length > 0, `Empty ru value for ${key}`);
			assert.deepEqual(
				extractPlaceholders(en[key]),
				extractPlaceholders(ru[key]),
				`Placeholder mismatch for ${key}`,
			);
		}
	});

	it('ensures all referenced keys exist and no dead keys remain', () => {
		const files = [
			...collectSourceFiles(path.join(ROOT_DIR, 'src')),
			path.join(ROOT_DIR, 'settings.ts'),
		];
		const combinedSource = files.map((file) => fs.readFileSync(file, 'utf8')).join('\n');

		for (const match of combinedSource.matchAll(/messages\.([A-Z0-9_]+)/g)) {
			const key = match[1];

			assert.ok(key in en, `Missing i18n key referenced via messages.${key}`);
		}

		for (const match of combinedSource.matchAll(/format\(\s*['"]([A-Z0-9_]+)['"]/g)) {
			const key = match[1];

			assert.ok(key in en, `Missing i18n key referenced via format('${key}')`);
		}

		const unused = enKeys.filter((key) => !new RegExp(`\\b${key}\\b`).test(combinedSource));

		assert.deepEqual(unused, [], `Unused i18n keys found: ${unused.join(', ')}`);
	});
});
