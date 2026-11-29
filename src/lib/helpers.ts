import type { GraphRecord, Relation } from '$lib/core/types';
import { getTypeDef } from '$lib/stores/graph';

export function recordName(rec: GraphRecord): string {
	const schema = getTypeDef(rec.type);
	if (schema) {
		const typeKey = Object.keys(schema).find((k) => schema[k]?.isType);
		if (typeKey) {
			const v = rec.properties[typeKey];
			if (v !== undefined && v !== null && v !== '') return String(v);
		}
	}
	return (rec.properties.name as string) || rec.id;
}

export function slugify(s: string): string {
	const slug = s
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.replace(/_+/g, '_');
	return slug || 'record';
}

export function uniqueRecordId(
	base: string,
	existing: ReadonlyArray<string> | ReadonlySet<string>
): string {
	const taken = new Set(existing);
	if (!taken.has(base)) return base;
	let candidate = `${base}_2`;
	let i = 3;
	while (taken.has(candidate)) {
		candidate = `${base}_${i}`;
		i += 1;
	}
	return candidate;
}

const OBSERVATION_STAT_KEYS = new Set([
	'attempts',
	'successes',
	'qty',
	'spread',
	'qty_sum',
	'qty_sumsq',
	'qty_count'
]);

export function relationValueParts(rel: Relation): string[] {
	const qty = rel.properties.qty as number | undefined;
	const spread = rel.properties.spread as number | undefined;
	const parts: string[] = [];
	if (qty !== undefined) {
		parts.push(spread ? `qty ×${qty} ±${spread}` : `qty ×${qty}`);
	}
	for (const [key, value] of Object.entries(rel.properties)) {
		if (OBSERVATION_STAT_KEYS.has(key)) continue;
		parts.push(`${key}: ${JSON.stringify(value)}`);
	}
	return parts;
}

export function relationStatParts(rel: Relation): string[] {
	const attempts = rel.properties.attempts as number | undefined;
	const successes = rel.properties.successes as number | undefined;
	const parts = relationValueParts(rel);
	if (attempts && attempts > 0) {
		parts.unshift(
			`${successes ?? 0}/${attempts} (${(((successes ?? 0) / attempts) * 100).toFixed(0)}%)`
		);
	}
	return parts;
}

function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

function toCount(v: unknown): number {
	const n = Number(v);
	return Number.isFinite(n) ? n : 0;
}

function applyQtySample(props: Record<string, unknown>, qty: number): void {
	const sum = toCount(props.qty_sum) + qty;
	const sumsq = toCount(props.qty_sumsq) + qty * qty;
	const count = toCount(props.qty_count) + 1;
	props.qty_sum = sum;
	props.qty_sumsq = sumsq;
	props.qty_count = count;
	const mean = sum / count;
	const variance = Math.max(0, sumsq / count - mean * mean);
	props.qty = round1(mean);
	props.spread = round1(Math.sqrt(variance));
}

export function recordObservation(
	properties: Record<string, unknown>,
	opts: { hit: boolean; qty?: number }
): Record<string, unknown> {
	const props: Record<string, unknown> = { ...properties };
	props.attempts = toCount(props.attempts) + 1;
	if (!opts.hit) return props;
	props.successes = toCount(props.successes) + 1;
	if (typeof opts.qty === 'number' && Number.isFinite(opts.qty)) {
		applyQtySample(props, opts.qty);
	}
	return props;
}

export interface GroupObservationOutcome {
	id: string;
	hit: boolean;
	qty?: number;
}

export function recordGroupObservation(
	members: Relation[],
	outcomes: GroupObservationOutcome[]
): Relation[] {
	const outcomeById = new Map(outcomes.map((o) => [o.id, o]));
	const base = members.reduce((max, r) => Math.max(max, toCount(r.properties.attempts)), 0);
	const attempts = base + 1;
	const updates: Relation[] = [];
	for (const r of members) {
		const outcome = outcomeById.get(r.id);
		const hasAttempts = Object.prototype.hasOwnProperty.call(r.properties, 'attempts');
		if (!outcome && !hasAttempts) continue;
		const props: Record<string, unknown> = { ...r.properties, attempts };
		if (outcome?.hit) {
			props.successes = toCount(props.successes) + 1;
			if (typeof outcome.qty === 'number' && Number.isFinite(outcome.qty)) {
				applyQtySample(props, outcome.qty);
			}
		}
		updates.push({ ...r, properties: props });
	}
	return updates;
}

export type FilterToken =
	| { kind: 'type'; value: string }
	| { kind: 'exists'; key: string }
	| { kind: 'contains'; key: string; value: string }
	| { kind: 'cmp'; key: string; op: '=' | '!=' | '>' | '>=' | '<' | '<='; value: string }
	| { kind: 'text'; value: string };

const TOKEN_RE = /^([A-Za-z_][\w-]*)(>=|<=|!=|>|<|=|:|~)(.*)$/;

function unquote(s: string): string {
	const t = s.trim();
	if (
		t.length >= 2 &&
		((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))
	) {
		return t.slice(1, -1);
	}
	return t;
}

export function tokenizeQuery(query: string): string[] {
	return query.match(/(?:[^\s"']|"[^"]*"|'[^']*')+/g) ?? [];
}

export function parseQuery(query: string): FilterToken[] {
	return tokenizeQuery(query).map((token) => {
		const m = token.match(TOKEN_RE);
		if (!m) return { kind: 'text', value: unquote(token) } satisfies FilterToken;
		const [, key, rawOp, rawValue] = m;
		let op = rawOp;
		const value = unquote(rawValue);
		if (key === 'type') {
			if (op !== ':' && op !== '=')
				return { kind: 'text', value: unquote(token) } satisfies FilterToken;
			return { kind: 'type', value } satisfies FilterToken;
		}
		if (value === '*') return { kind: 'exists', key } satisfies FilterToken;
		if (op === ':') op = '=';
		if (op === '~') return { kind: 'contains', key, value } satisfies FilterToken;
		return {
			kind: 'cmp',
			key,
			op: op as '=' | '!=' | '>' | '>=' | '<' | '<=',
			value
		} satisfies FilterToken;
	});
}

function toNum(v: unknown): number | null {
	if (typeof v === 'number') return Number.isFinite(v) ? v : null;
	if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
	return null;
}

function matchToken(rec: GraphRecord, token: FilterToken): boolean {
	const props = rec.properties ?? {};
	switch (token.kind) {
		case 'type':
			return rec.type.toLowerCase() === token.value.toLowerCase();
		case 'exists':
			return token.key in props;
		case 'text': {
			const needle = token.value.toLowerCase();
			const fields = [
				recordName(rec),
				rec.id,
				rec.type,
				...Object.entries(props).flatMap(([k, v]) => [
					k,
					typeof v === 'object' ? JSON.stringify(v) : String(v)
				])
			];
			return fields.some((f) => f.toLowerCase().includes(needle));
		}
		case 'contains':
			return String(props[token.key] ?? '')
				.toLowerCase()
				.includes(token.value.toLowerCase());
		case 'cmp': {
			if (!(token.key in props)) return false;
			const v = props[token.key];
			if (token.op === '=' || token.op === '!=') {
				const equal = compareEqual(v, token.value);
				return token.op === '=' ? equal : !equal;
			}
			const a = toNum(v);
			const b = toNum(token.value);
			if (a === null || b === null) return false;
			switch (token.op) {
				case '>':
					return a > b;
				case '>=':
					return a >= b;
				case '<':
					return a < b;
				case '<=':
					return a <= b;
			}
		}
	}
	return false;
}

function compareEqual(actual: unknown, expected: string): boolean {
	const a = toNum(actual);
	const b = toNum(expected);
	if (a !== null && b !== null) return a === b;
	return String(actual).toLowerCase() === expected.toLowerCase();
}

export function matchQuery(rec: GraphRecord, query: string): boolean {
	const tokens = parseQuery(query);
	return tokens.every((t) => matchToken(rec, t));
}
