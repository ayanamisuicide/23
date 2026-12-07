import { metro, type patcher } from '@unbound-app/api';
import type { AnyProps } from '@unbound-app/api/metro';

type Cleanup = () => void;
type Patcher = Pick<typeof patcher, 'after' | 'before'>;

export type ElementNode = {
	key?: unknown;
	type?: unknown;
	props?: {
		children?: unknown;
		hasIcons?: unknown;
		label?: unknown;
		onPress?: unknown;
	};
};

const MAX_DEPTH = 15;

const DIRECT_SHEETS: readonly (readonly [path: string, key: string])[] = [
	[
		'modules/messages/native/long_press/LongPressMessageActionSheet.tsx',
		'MessageLongPressActionSheet',
	],
];

export function isElementNode(value: unknown): value is ElementNode {
	return typeof value === 'object' && value !== null;
}

function getElementName(element: ElementNode): string | undefined {
	const { type } = element;

	if (typeof type === 'string') return type;
	if (typeof type === 'function') {
		return (type as { displayName?: string; name?: string }).displayName ?? type.name;
	}

	if (typeof type === 'object' && type !== null) {
		const obj = type as {
			displayName?: string;
			name?: string;
			render?: { displayName?: string; name?: string };
			type?: { displayName?: string; name?: string };
		};

		return (
			obj.displayName ??
			obj.name ??
			obj.render?.displayName ??
			obj.render?.name ??
			obj.type?.displayName ??
			obj.type?.name
		);
	}

	return undefined;
}

export function findElement(
	node: unknown,
	predicate: (element: ElementNode) => boolean,
	depth = 0,
): ElementNode | undefined {
	if (depth > MAX_DEPTH || !isElementNode(node)) return undefined;

	if (Array.isArray(node)) {
		for (const child of node) {
			const match = findElement(child, predicate, depth + 1);

			if (match) return match;
		}

		return undefined;
	}

	if (predicate(node)) return node;

	return findElement(node.props?.children, predicate, depth + 1);
}

function isRow(value: unknown): value is ElementNode {
	if (!isElementNode(value) || !isElementNode(value.props) || Array.isArray(value.props)) {
		return false;
	}

	return typeof value.props.label === 'string' && typeof value.props.onPress === 'function';
}

export function isActionSheetRowGroup(value: unknown): value is ElementNode {
	if (!isElementNode(value) || Array.isArray(value)) return false;
	if (getElementName(value) === 'ActionSheetRowGroup') return true;

	const children = value.props?.children;

	if (typeof value.props?.hasIcons !== 'boolean' || !Array.isArray(children)) return false;

	return children.length > 0 && children.every(isRow);
}

function findRenderTarget(owner: AnyProps, key = 'default') {
	let holder: AnyProps = owner;
	let prop = key;
	let current: unknown = owner[key];

	while (current && typeof current === 'object') {
		const record = current as AnyProps;
		const next = record.type ? 'type' : record.render ? 'render' : null;

		if (!next) break;

		holder = record;
		prop = next;
		current = record[next];
	}

	return typeof current === 'function' ? { holder, key: prop } : null;
}

export type SheetRender = (result: unknown) => unknown;

export type ActionSheetHost<P> = {
	openLazy: (sheet?: Promise<AnyProps | undefined>, key?: unknown, props?: P) => void;
	hideActionSheet: (key: string) => void;
};

export function patchLazySheets<P>(
	Patcher: Patcher,
	ActionSheets: ActionSheetHost<P>,
	onOpen: (key: string, props: P) => SheetRender | undefined,
): Cleanup {
	const patchedModules = new WeakSet<AnyProps>();
	const unpatches: Cleanup[] = [];
	let disposed = false;

	function patchModule(module: AnyProps | undefined, render: SheetRender) {
		if (disposed || !module || patchedModules.has(module)) return;

		patchedModules.add(module);

		const target = findRenderTarget(module);

		if (!target) return;

		unpatches.push(Patcher.after(target.holder, target.key, ({ result }) => render(result)));
	}

	for (const [path, key] of DIRECT_SHEETS) {
		unpatches.push(
			metro.onModuleLoaded(metro.filters.byFilePath(path), (module: AnyProps) => {
				const target = findRenderTarget(module);

				if (disposed || !target || patchedModules.has(module)) return;

				patchedModules.add(module);
				unpatches.push(
					Patcher.after(target.holder, target.key, ({ args: [props], result }) => {
						const render = props ? onOpen(key, props as P) : undefined;

						return render ? render(result) : result;
					}),
				);
			}),
		);
	}

	unpatches.push(
		Patcher.before(ActionSheets, 'openLazy', ({ args: [sheet, key, props] }) => {
			if (typeof key !== 'string' || !sheet?.then || !props) return;

			const render = onOpen(key, props);

			if (!render) return;

			sheet.then((module) => patchModule(module, render)).catch(() => undefined);
		}),
	);

	return () => {
		disposed = true;

		for (const unpatch of unpatches.splice(0)) unpatch();
	};
}
