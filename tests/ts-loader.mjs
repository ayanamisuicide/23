import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC_DIR = new URL('../src/', import.meta.url);
const EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs'];

function resolveWithExtension(baseUrl) {
	for (const ext of EXTENSIONS) {
		const candidate = new URL(`${baseUrl.href}${ext}`);

		if (fs.existsSync(fileURLToPath(candidate))) {
			return candidate.href;
		}
	}

	return null;
}

export async function resolve(specifier, context, nextResolve) {
	if (specifier.startsWith('~/') && !specifier.includes('?')) {
		const base = new URL(specifier.slice(2), SRC_DIR);
		const matched = resolveWithExtension(base);

		if (matched) {
			return nextResolve(matched, context);
		}
	}

	if (
		(specifier.startsWith('./') || specifier.startsWith('../')) &&
		!specifier.includes('?') &&
		!/\.[a-z0-9]+$/i.test(specifier) &&
		context.parentURL
	) {
		const base = new URL(specifier, context.parentURL);
		const matched = resolveWithExtension(base);

		if (matched) {
			return nextResolve(matched, context);
		}
	}

	return nextResolve(specifier, context);
}
