export type MessageCollection<T> =
	| readonly T[]
	| {
			_array?: readonly T[];
			toArray?: () => readonly T[];
	  };

export function asReadonlyMessageList<T>(
	collection: MessageCollection<T> | undefined,
): readonly T[] {
	if (!collection) return [];
	if (Array.isArray(collection)) return collection;
	if ('_array' in collection && Array.isArray(collection._array)) return collection._array;
	if ('toArray' in collection && typeof collection.toArray === 'function') {
		const arr = collection.toArray();

		return Array.isArray(arr) ? arr : [];
	}

	return [];
}

export function toMessageArray<T>(collection: MessageCollection<T> | undefined): T[] {
	return [...asReadonlyMessageList(collection)];
}
