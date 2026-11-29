import type { ObjectType, PropertySchema } from './types';

export function findType(types: readonly ObjectType[], id: string): ObjectType | undefined {
	return types.find((t) => t.id === id);
}

export function ownTypeSchema(typeId: string, types: readonly ObjectType[]): PropertySchema {
	return findType(types, typeId)?.properties ?? {};
}

/**
 * Resolve a type's schema by walking its parent chain (nearest parent wins) and
 * merging each property definition key-by-key. Own definitions override inherited
 * ones but keep any inherited fields they do not redeclare.
 */
export function resolveTypeSchema(
	typeId: string,
	types: readonly ObjectType[],
	seen: Set<string> = new Set()
): PropertySchema {
	if (seen.has(typeId)) return {};
	const type = findType(types, typeId);
	if (!type) return {};
	seen.add(typeId);

	const inherited = type.parent ? resolveTypeSchema(type.parent, types, seen) : {};
	const merged: PropertySchema = { ...inherited };
	for (const [key, def] of Object.entries(type.properties ?? {})) {
		merged[key] = { ...(inherited[key] ?? {}), ...def };
	}
	return merged;
}

/** The schema a type inherits from its parent, resolved through the whole chain. */
export function inheritedTypeSchema(typeId: string, types: readonly ObjectType[]): PropertySchema {
	const parent = findType(types, typeId)?.parent;
	return parent ? resolveTypeSchema(parent, types) : {};
}

/** All types whose ancestor chain includes `typeId`. */
export function descendantIds(typeId: string, types: readonly ObjectType[]): Set<string> {
	const result = new Set<string>();
	for (const candidate of types) {
		if (candidate.id === typeId) continue;
		let current: string | undefined = candidate.parent;
		const guard = new Set<string>();
		while (current && !guard.has(current)) {
			if (current === typeId) {
				result.add(candidate.id);
				break;
			}
			guard.add(current);
			current = findType(types, current)?.parent;
		}
	}
	return result;
}

/** Whether `typeId` may set `parentId` without creating a cycle or self-reference. */
export function canInheritFrom(
	typeId: string,
	parentId: string,
	types: readonly ObjectType[]
): boolean {
	if (typeId === parentId) return false;
	return !descendantIds(typeId, types).has(parentId);
}
