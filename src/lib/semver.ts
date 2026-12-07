export function compareSemver(a: string, b: string): number {
	const parse = (version: string) =>
		version
			.trim()
			.replace(/^v/i, '')
			.split('-')[0]
			.split('.')
			.map((part) => Number.parseInt(part, 10) || 0);

	const left = parse(a);
	const right = parse(b);
	const length = Math.max(left.length, right.length, 3);

	for (let i = 0; i < length; i++) {
		const diff = (left[i] ?? 0) - (right[i] ?? 0);

		if (diff !== 0) return diff;
	}

	return 0;
}
