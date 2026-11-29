import { describe, expect, it } from 'vitest';
import {
	matchQuery,
	parseQuery,
	recordGroupObservation,
	recordName,
	recordObservation,
	relationStatParts,
	relationValueParts,
	slugify,
	uniqueRecordId
} from './helpers';
import { objectTypes } from './stores/graph';
import type { GraphRecord, Relation } from './core/types';

function makeRecord(partial: Partial<GraphRecord> & { id: string }): GraphRecord {
	return {
		type: 'item',
		properties: {},
		updatedAt: 0,
		...partial
	};
}

describe('slugify', () => {
	it('converts human names into underscore ids', () => {
		expect(slugify('First Note')).toBe('first_note');
		expect(slugify('Important Note')).toBe('important_note');
		expect(slugify('  Iron-Sword!  ')).toBe('iron_sword');
		expect(slugify('Titled_Note')).toBe('titled_note');
		expect(slugify('a__b--c')).toBe('a_b_c');
	});

	it('falls back to a default for empty or non-ascii input', () => {
		expect(slugify('')).toBe('record');
		expect(slugify('   ')).toBe('record');
		expect(slugify('Железный меч')).toBe('record');
	});
});

describe('uniqueRecordId', () => {
	it('returns the base id when it is free', () => {
		expect(uniqueRecordId('note', ['iron_sword'])).toBe('note');
	});

	it('appends a numeric suffix when taken', () => {
		expect(uniqueRecordId('note', ['note'])).toBe('note_2');
		expect(uniqueRecordId('note', ['note', 'note_2', 'note_3'])).toBe('note_4');
	});

	it('works with a Set of existing ids', () => {
		expect(uniqueRecordId('note', new Set(['note', 'note_2']))).toBe('note_3');
	});
});

describe('recordName', () => {
	it('falls back to properties.name without a type schema', () => {
		objectTypes.set([]);
		const rec = makeRecord({ id: 'first_note', properties: { name: 'First Note' } });
		expect(recordName(rec)).toBe('First Note');
	});

	it('falls back to the id when no name property exists', () => {
		objectTypes.set([]);
		const rec = makeRecord({ id: 'iron_sword', properties: {} });
		expect(recordName(rec)).toBe('iron_sword');
	});

	it('prefers the isType property over name', () => {
		objectTypes.set([{ id: 'note', properties: { title: { isType: true }, note: {} } }]);
		const rec = makeRecord({
			id: 'note_1',
			type: 'note',
			properties: { title: 'Important Note', name: 'something-else' }
		});
		expect(recordName(rec)).toBe('Important Note');
	});

	it('ignores empty isType values', () => {
		objectTypes.set([{ id: 'note', properties: { title: { isType: true } } }]);
		const rec = makeRecord({ id: 'note_1', type: 'note', properties: { title: '' } });
		expect(recordName(rec)).toBe('note_1');
	});
});

describe('relationStatParts', () => {
	it('formats attempts/successes and qty ahead of the remaining keys', () => {
		const rel = {
			id: 'r1',
			type: 'input',
			fromId: 'a',
			toId: 'b',
			properties: { attempts: 5, successes: 3, qty: 2, source: 'notebook' }
		};
		expect(relationStatParts(rel)).toEqual(['3/5 (60%)', 'qty ×2', 'source: "notebook"']);
	});

	it('renders quantity spread and hides it from the generic tail', () => {
		const rel = {
			id: 'r4',
			type: 'output',
			fromId: 'a',
			toId: 'b',
			properties: { qty: 2, spread: 1, attempts: 8, successes: 5 }
		};
		expect(relationStatParts(rel)).toEqual(['5/8 (63%)', 'qty ×2 ±1']);
	});

	it('returns an empty array for empty properties', () => {
		const rel = { id: 'r2', type: 'input', fromId: 'a', toId: 'b', properties: {} };
		expect(relationStatParts(rel)).toEqual([]);
	});

	it('skips stats that are absent', () => {
		const rel = { id: 'r3', type: 'output', fromId: 'a', toId: 'b', properties: { note: 'hello' } };
		expect(relationStatParts(rel)).toEqual(['note: "hello"']);
	});

	it('hides quantity accumulators from the generic tail', () => {
		const rel = {
			id: 'r5',
			type: 'output',
			fromId: 'a',
			toId: 'b',
			properties: {
				attempts: 2,
				successes: 2,
				qty: 3,
				spread: 1,
				qty_sum: 6,
				qty_sumsq: 20,
				qty_count: 2
			}
		};
		expect(relationStatParts(rel)).toEqual(['2/2 (100%)', 'qty ×3 ±1']);
	});
});

describe('relationValueParts', () => {
	it('omits the group-level attempts/successes counters', () => {
		const rel: Relation = {
			id: 'r1',
			type: 'input',
			fromId: 'a',
			toId: 'b',
			properties: { attempts: 5, successes: 3, qty: 2, source: 'notebook' }
		};
		expect(relationValueParts(rel)).toEqual(['qty ×2', 'source: "notebook"']);
	});

	it('returns nothing when only observation counters are present', () => {
		const rel: Relation = {
			id: 'r2',
			type: 'output',
			fromId: 'a',
			toId: 'b',
			properties: { attempts: 8, successes: 5 }
		};
		expect(relationValueParts(rel)).toEqual([]);
	});

	it('formats quantity spread', () => {
		const rel: Relation = {
			id: 'r3',
			type: 'output',
			fromId: 'a',
			toId: 'b',
			properties: { qty: 2, spread: 1, attempts: 8, successes: 5 }
		};
		expect(relationValueParts(rel)).toEqual(['qty ×2 ±1']);
	});
});

describe('recordObservation', () => {
	it('counts an attempt on a miss', () => {
		expect(recordObservation({ attempts: 3, successes: 1 }, { hit: false })).toEqual({
			attempts: 4,
			successes: 1
		});
	});

	it('counts attempt and success on a hit', () => {
		expect(recordObservation({}, { hit: true })).toEqual({ attempts: 1, successes: 1 });
	});

	it('updates the running quantity mean and spread on hits', () => {
		const first = recordObservation({}, { hit: true, qty: 2 });
		expect(first.qty).toBe(2);
		expect(first.spread).toBe(0);
		expect(first.qty_count).toBe(1);

		const second = recordObservation(first, { hit: true, qty: 4 });
		expect(second.qty).toBe(3);
		expect(second.spread).toBe(1);
		expect(second.qty_count).toBe(2);
	});

	it('does not touch the quantity on a miss', () => {
		const props = recordObservation({}, { hit: false, qty: 5 });
		expect(props.qty).toBeUndefined();
		expect(props.qty_count).toBeUndefined();
	});

	it('accumulates even when stored counts are numeric strings', () => {
		expect(recordObservation({ attempts: '10', successes: '1' }, { hit: true })).toMatchObject({
			attempts: 11,
			successes: 2
		});
	});
});

describe('recordGroupObservation', () => {
	function rel(id: string, properties: Record<string, unknown> = {}): Relation {
		return { id, type: 'output', fromId: 's', toId: 't', properties };
	}

	it('shares one attempt across every outcome in the group', () => {
		const updates = recordGroupObservation(
			[rel('a', { attempts: 3, successes: 1 }), rel('b')],
			[
				{ id: 'a', hit: false },
				{ id: 'b', hit: true }
			]
		);
		const byId = new Map(updates.map((r) => [r.id, r.properties]));
		expect(byId.get('a')).toMatchObject({ attempts: 4, successes: 1 });
		expect(byId.get('b')).toMatchObject({ attempts: 4, successes: 1 });
	});

	it('lets a newly added outcome inherit the group attempt count', () => {
		const updates = recordGroupObservation(
			[rel('old', { attempts: 7, successes: 3 }), rel('new')],
			[{ id: 'new', hit: true, qty: 1 }]
		);
		const byId = new Map(updates.map((r) => [r.id, r.properties]));
		expect(byId.get('old')).toMatchObject({ attempts: 8, successes: 3 });
		expect(byId.get('new')).toMatchObject({ attempts: 8, successes: 1, qty: 1 });
	});

	it('leaves members without attempts or hits untouched', () => {
		const updates = recordGroupObservation(
			[rel('out', { attempts: 2 }), rel('at', {})],
			[{ id: 'out', hit: false }]
		);
		expect(updates.map((r) => r.id)).toEqual(['out']);
	});

	it('bumps members that already carry an attempt count (e.g. input edges)', () => {
		const updates = recordGroupObservation(
			[rel('out', {}), rel('in', { qty: 2, attempts: 5, successes: 3 })],
			[{ id: 'out', hit: true }]
		);
		const byId = new Map(updates.map((r) => [r.id, r.properties]));
		expect(byId.get('in')).toMatchObject({ qty: 2, attempts: 6, successes: 3 });
		expect(byId.get('out')).toMatchObject({ attempts: 6, successes: 1 });
	});
});

describe('parseQuery', () => {
	it('parses type tokens', () => {
		expect(parseQuery('type:item')).toEqual([{ kind: 'type', value: 'item' }]);
	});

	it('parses comparison, contains and existence operators', () => {
		expect(parseQuery('aspect>=5')).toEqual([{ kind: 'cmp', key: 'aspect', op: '>=', value: '5' }]);
		expect(parseQuery('name!=lighthouse')).toEqual([
			{ kind: 'cmp', key: 'name', op: '!=', value: 'lighthouse' }
		]);
		expect(parseQuery('note~glow')).toEqual([{ kind: 'contains', key: 'note', value: 'glow' }]);
		expect(parseQuery('qty:*')).toEqual([{ kind: 'exists', key: 'qty' }]);
	});

	it('treats colon and equals on properties as equality', () => {
		expect(parseQuery('name:lighthouse')).toEqual([
			{ kind: 'cmp', key: 'name', op: '=', value: 'lighthouse' }
		]);
	});

	it('supports quoted values with spaces and bare text tokens', () => {
		expect(parseQuery('name:"First Note" hello')).toEqual([
			{ kind: 'cmp', key: 'name', op: '=', value: 'First Note' },
			{ kind: 'text', value: 'hello' }
		]);
	});
});

describe('matchQuery', () => {
	const rec = makeRecord({
		id: 'first_note',
		type: 'item',
		properties: { name: 'First Note', aspect: 5, note: 'a glowing ember', fire: true, rare: true }
	});

	it('matches type, flag and free text (AND-ed)', () => {
		expect(matchQuery(rec, 'type:item')).toBe(true);
		expect(matchQuery(rec, 'type:other')).toBe(false);
		expect(matchQuery(rec, 'fire:*')).toBe(true);
		expect(matchQuery(rec, 'fire:true')).toBe(true);
		expect(matchQuery(rec, 'Note')).toBe(true);
		expect(matchQuery(rec, 'type:item fire:*')).toBe(true);
		expect(matchQuery(rec, 'type:item water:*')).toBe(false);
	});

	it('searches all fields for a bare token', () => {
		expect(matchQuery(rec, 'first_note')).toBe(true);
		expect(matchQuery(rec, 'item')).toBe(true);
		expect(matchQuery(rec, 'fire')).toBe(true);
		expect(matchQuery(rec, 'ember')).toBe(true);
		expect(matchQuery(rec, 'aspect')).toBe(true);
		expect(matchQuery(rec, 'nothing-here')).toBe(false);
	});

	it('compares numbers numerically', () => {
		expect(matchQuery(rec, 'aspect>3')).toBe(true);
		expect(matchQuery(rec, 'aspect>=5')).toBe(true);
		expect(matchQuery(rec, 'aspect<5')).toBe(false);
		expect(matchQuery(rec, 'aspect=5')).toBe(true);
		expect(matchQuery(rec, 'aspect!=5')).toBe(false);
	});

	it('does not match numeric operators against non-numeric values', () => {
		expect(matchQuery(rec, 'note>3')).toBe(false);
	});

	it('supports substring contains and existence checks', () => {
		expect(matchQuery(rec, 'note~glow')).toBe(true);
		expect(matchQuery(rec, 'note~stone')).toBe(false);
		expect(matchQuery(rec, 'aspect:*')).toBe(true);
		expect(matchQuery(rec, 'missing:*')).toBe(false);
	});

	it('matches everything for an empty query', () => {
		expect(matchQuery(rec, '')).toBe(true);
	});
});
