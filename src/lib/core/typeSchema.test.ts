import { describe, expect, it } from 'vitest';
import {
	canInheritFrom,
	descendantIds,
	inheritedTypeSchema,
	ownTypeSchema,
	resolveTypeSchema
} from './typeSchema';
import type { ObjectType } from './types';

const types: ObjectType[] = [
	{
		id: 'entity',
		properties: {
			name: { label: 'Name', type: 'string', isType: true },
			description: { type: 'string' }
		}
	},
	{
		id: 'item',
		parent: 'entity',
		properties: {
			damage: { type: 'number' },
			name: { label: 'Item name' }
		}
	},
	{
		id: 'weapon',
		parent: 'item',
		properties: {
			damage: { default: 1 },
			ranged: { type: 'boolean' }
		}
	}
];

describe('resolveTypeSchema', () => {
	it('merges the parent chain root-first and lets own keys win', () => {
		expect(resolveTypeSchema('weapon', types)).toEqual({
			name: { label: 'Item name', type: 'string', isType: true },
			description: { type: 'string' },
			damage: { type: 'number', default: 1 },
			ranged: { type: 'boolean' }
		});
	});

	it('returns own properties when there is no parent', () => {
		expect(resolveTypeSchema('entity', types)).toEqual(types[0].properties);
	});

	it('falls back to own properties when the parent does not exist', () => {
		const orphan: ObjectType[] = [
			{ id: 'orphan', parent: 'missing', properties: { value: { type: 'number' } } }
		];
		expect(resolveTypeSchema('orphan', orphan)).toEqual({ value: { type: 'number' } });
	});

	it('returns an empty schema for an unknown type', () => {
		expect(resolveTypeSchema('nope', types)).toEqual({});
	});

	it('stops when the parent chain contains a cycle', () => {
		const cyclic: ObjectType[] = [
			{ id: 'a', parent: 'b', properties: { a: { type: 'number' } } },
			{ id: 'b', parent: 'a', properties: { b: { type: 'number' } } }
		];
		expect(resolveTypeSchema('a', cyclic)).toEqual({
			a: { type: 'number' },
			b: { type: 'number' }
		});
	});
});

describe('inheritedTypeSchema', () => {
	it('resolves everything above the type, excluding its own properties', () => {
		expect(inheritedTypeSchema('weapon', types)).toEqual({
			name: { label: 'Item name', type: 'string', isType: true },
			description: { type: 'string' },
			damage: { type: 'number' }
		});
	});

	it('returns an empty schema for a root type', () => {
		expect(inheritedTypeSchema('entity', types)).toEqual({});
	});
});

describe('ownTypeSchema', () => {
	it('returns only the type’s own properties', () => {
		expect(ownTypeSchema('item', types)).toEqual({
			damage: { type: 'number' },
			name: { label: 'Item name' }
		});
	});
});

describe('descendantIds', () => {
	it('collects the whole subtree below a type', () => {
		expect(descendantIds('entity', types)).toEqual(new Set(['item', 'weapon']));
		expect(descendantIds('item', types)).toEqual(new Set(['weapon']));
		expect(descendantIds('weapon', types)).toEqual(new Set());
	});
});

describe('canInheritFrom', () => {
	it('rejects self-inheritance', () => {
		expect(canInheritFrom('item', 'item', types)).toBe(false);
	});

	it('rejects inheriting from a descendant', () => {
		expect(canInheritFrom('entity', 'weapon', types)).toBe(false);
	});

	it('allows inheriting from an ancestor or unrelated type', () => {
		expect(canInheritFrom('weapon', 'entity', types)).toBe(true);
	});
});
