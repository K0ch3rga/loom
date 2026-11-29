import { writable, get } from 'svelte/store';
import { DatabaseService } from '$lib/core/DBService';
import { GraphService } from '$lib/core/GraphService';
import { resolveTypeSchema } from '$lib/core/typeSchema';
import { getActiveWorkspaceId, getDbName } from '$lib/core/workspaces';
import type { GraphRecord, ObjectType, PropertySchema, Relation } from '$lib/core/types';

export const records = writable<GraphRecord[]>([]);
export const relations = writable<Relation[]>([]);
export const objectTypes = writable<ObjectType[]>([]);
export const loaded = writable(false);
export const activeWorkspaceId = writable(getActiveWorkspaceId());

let graph: GraphService | null = null;

export async function initGraph(dbName?: string) {
	const name = dbName ?? getDbName(get(activeWorkspaceId));
	if (graph?.core.db && graph.core.dbName === name) {
		loaded.set(true);
		await refresh();
		return;
	}
	graph = null;
	records.set([]);
	relations.set([]);
	objectTypes.set([]);
	loaded.set(false);
	const db = new DatabaseService(name);
	await db.connect();
	graph = new GraphService(db);
	activeWorkspaceId.set(getActiveWorkspaceId());
	loaded.set(true);
	await refresh();
}

export async function switchWorkspace(id: string) {
	const { setActiveWorkspaceId } = await import('$lib/core/workspaces');
	setActiveWorkspaceId(id);
	activeWorkspaceId.set(id);
	await initGraph(getDbName(id));
}

export function getGraph(): GraphService | null {
	return graph;
}

export async function getRecord(id: string): Promise<GraphRecord | undefined> {
	if (!graph) return undefined;
	return graph.getRecord(id);
}

export async function refresh() {
	if (!graph) return;
	const tx = graph.core.getTransaction(['records', 'relations', 'object_types'], 'readonly');
	const recordsStore = tx.objectStore('records');
	const relationsStore = tx.objectStore('relations');
	const typesStore = tx.objectStore('object_types');

	const [allRecords, allRelations, allTypes] = await Promise.all([
		new Promise<GraphRecord[]>((resolve) => {
			const req = recordsStore.getAll();
			req.onsuccess = () => {
				resolve(req.result);
			};
			req.onerror = () => resolve([]);
		}),
		new Promise<Relation[]>((resolve) => {
			const req = relationsStore.getAll();
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve([]);
		}),
		new Promise<ObjectType[]>((resolve) => {
			const req = typesStore.getAll();
			req.onsuccess = () => resolve(req.result ?? []);
			req.onerror = () => resolve([]);
		})
	]);

	records.set(allRecords);
	relations.set(allRelations);
	objectTypes.set(allTypes);
}

export async function ensureObjectType(type: string) {
	if (!graph) return;
	if (!get(objectTypes).some((t) => t.id === type)) {
		await graph.createObjectType(type, {});
	}
}

export async function addRecord(
	id: string,
	type: string,
	properties: Record<string, unknown> = {}
) {
	if (!graph) return;
	await ensureObjectType(type);
	await graph.createRecord(id, type, properties);
	await refresh();
}

export async function removeRecord(id: string) {
	if (!graph) return;
	await graph.deleteRecord(id);
	await refresh();
}

export async function addRelation(
	id: string,
	type: string,
	fromId: string,
	toId: string,
	properties: Record<string, unknown> = {},
	group?: string
) {
	if (!graph) return;
	await graph.createRelation(id, type, fromId, toId, properties, group);
	await refresh();
}

export async function updateRelation(rel: Relation) {
	if (!graph) return;
	await graph.updateRelation(rel);
	await refresh();
}

export async function addRecordAndRelation(
	recordId: string,
	recordType: string,
	recordProperties: Record<string, unknown>,
	relationType: string,
	fromId: string,
	toId: string,
	relationProperties: Record<string, unknown> = {},
	group?: string
) {
	if (!graph) return;
	await graph.createRecord(recordId, recordType, recordProperties);
	const relId = `rel_${fromId}_${toId}_${Date.now()}`;
	await graph.createRelation(relId, relationType, fromId, toId, relationProperties, group);
	await refresh();
}

export interface RelationLink {
	rel: Relation;
	from: GraphRecord;
	to: GraphRecord;
}

function relLink(recs: Map<string, GraphRecord>, r: Relation): RelationLink | null {
	const from = recs.get(r.fromId);
	const to = recs.get(r.toId);
	if (!from || !to) return null;
	return { rel: r, from, to };
}

function participatingIn(recordId: string): Relation[] {
	return get(relations).filter((r) => r.fromId === recordId || r.toId === recordId);
}

export interface RelationGroup {
	key: string;
	group?: string;
	links: RelationLink[];
}

export function getAllRelationGroups(): RelationGroup[] {
	const recs = new Map(get(records).map((r) => [r.id, r]));
	const allRels = get(relations);

	const groups = new Map<string, RelationGroup>();
	for (const rel of allRels) {
		if (rel.group) {
			if (!groups.has(rel.group))
				groups.set(rel.group, { key: rel.group, group: rel.group, links: [] });
		}
	}

	const result: RelationGroup[] = [];
	for (const [key, group] of groups) {
		if (group.group === undefined) continue;
		const memberRels = allRels.filter((r) => r.group === group.group);
		const links = memberRels
			.map((r) => relLink(recs, r))
			.filter((l): l is RelationLink => l !== null);
		result.push({ key, group: group.group, links });
	}
	return result;
}

export function getRelationGroup(groupKey: string): RelationGroup | undefined {
	const recs = new Map(get(records).map((r) => [r.id, r]));
	const memberRels = get(relations).filter((r) => r.group === groupKey);
	if (memberRels.length === 0) return undefined;
	const links = memberRels
		.map((r) => relLink(recs, r))
		.filter((l): l is RelationLink => l !== null);
	return { key: groupKey, group: groupKey, links };
}

export function getRelationGroups(recordId: string): RelationGroup[] {
	const recs = new Map(get(records).map((r) => [r.id, r]));
	const participating = participatingIn(recordId);

	const groups = new Map<string, RelationGroup>();
	for (const p of participating) {
		const key = p.group || `rel_${p.id}`;
		if (!groups.has(key)) {
			groups.set(key, { key, group: p.group, links: [] });
		}
	}

	const result: RelationGroup[] = [];
	for (const [key, group] of groups) {
		const memberRels =
			group.group !== undefined
				? get(relations).filter((r) => r.group === group.group)
				: [participating.find((r) => `rel_${r.id}` === key)!];
		const links = memberRels
			.map((r) => relLink(recs, r))
			.filter((l): l is RelationLink => l !== null);
		result.push({ key, group: group.group, links });
	}
	return result;
}

export async function updateRecord(
	id: string,
	updates: Partial<Pick<GraphRecord, 'type' | 'properties'>>
) {
	if (!graph) return;
	const record = await graph.getRecord(id);
	if (!record) return;
	await graph.createRecord(
		record.id,
		updates.type ?? record.type,
		updates.properties ?? record.properties
	);
	await refresh();
}

export async function createObjectType(id: string, schema: PropertySchema, parent?: string) {
	if (!graph) return;
	await graph.createObjectType(id, schema, parent);
	await refresh();
}

export async function updateObjectType(
	id: string,
	updates: { properties?: PropertySchema; parent?: string | null }
) {
	if (!graph) return;
	const existing = get(objectTypes).find((t) => t.id === id);
	const properties = updates.properties ?? existing?.properties ?? {};
	const parent = updates.parent === undefined ? existing?.parent : updates.parent || undefined;
	await graph.createObjectType(id, properties, parent);
	await refresh();
}

export async function deleteObjectType(id: string) {
	if (!graph) return;
	for (const child of get(objectTypes).filter((t) => t.parent === id)) {
		await graph.createObjectType(child.id, child.properties);
	}
	await graph.deleteObjectType(id);
	await refresh();
}

export function getTypeRecords(): ObjectType[] {
	return get(objectTypes);
}

export function getObjectType(typeId: string): ObjectType | undefined {
	return get(objectTypes).find((t) => t.id === typeId);
}

/** The schema as seen by records of this type: inherited properties merged in. */
export function getTypeDef(typeId: string): PropertySchema | undefined {
	const types = get(objectTypes);
	if (!types.some((t) => t.id === typeId)) return undefined;
	return resolveTypeSchema(typeId, types);
}

/** Only the properties declared on this type, for editing without touching inherited ones. */
export function getOwnTypeDef(typeId: string): PropertySchema | undefined {
	return getObjectType(typeId)?.properties;
}
