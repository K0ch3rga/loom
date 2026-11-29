import type { DatabaseService } from './DBService';
import type { GraphRecord, ObjectType, PropertySchema, Relation } from './types';

function toPlain<T>(value: T): T {
	if (Array.isArray(value)) return value.map(toPlain) as T;
	if (value && typeof value === 'object') {
		const out: Record<string, unknown> = {};
		for (const key in value) out[key] = toPlain((value as Record<string, unknown>)[key]);
		return out as T;
	}
	return value;
}

export class GraphService {
	core: DatabaseService;

	constructor(dbCore: DatabaseService) {
		this.core = dbCore;
	}

	async createObjectType(
		id: string,
		properties: PropertySchema,
		parent?: string
	): Promise<ObjectType> {
		const tx = this.core.getTransaction(['object_types'], 'readwrite');
		const store = tx.objectStore('object_types');

		const type: ObjectType = { id, properties: toPlain(properties), updatedAt: Date.now() };
		if (parent) type.parent = parent;
		return new Promise((resolve, reject) => {
			const request = store.put(type);
			request.onsuccess = () => resolve(type);
			request.onerror = () => reject(request.error);
		});
	}

	async getObjectType(id: string): Promise<ObjectType | undefined> {
		const tx = this.core.getTransaction(['object_types'], 'readonly');
		const store = tx.objectStore('object_types');

		return new Promise((resolve, reject) => {
			const request = store.get(id);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	}

	async getObjectTypes(): Promise<ObjectType[]> {
		const tx = this.core.getTransaction(['object_types'], 'readonly');
		const store = tx.objectStore('object_types');

		return new Promise((resolve, reject) => {
			const request = store.getAll();
			request.onsuccess = () => resolve(request.result ?? []);
			request.onerror = () => reject(request.error);
		});
	}

	async deleteObjectType(id: string): Promise<void> {
		const tx = this.core.getTransaction(['object_types'], 'readwrite');
		const store = tx.objectStore('object_types');

		return new Promise((resolve, reject) => {
			const request = store.delete(id);
			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	async createRecord(
		id: string,
		type: string,
		properties: Record<string, unknown> = {}
	): Promise<GraphRecord> {
		const tx = this.core.getTransaction(['records'], 'readwrite');
		const store = tx.objectStore('records');

		const record: GraphRecord = {
			id,
			type,
			properties: toPlain(properties),
			updatedAt: Date.now()
		};
		return new Promise((resolve, reject) => {
			const request = store.put(record);
			request.onsuccess = () => resolve(record);
			request.onerror = () => reject(request.error);
		});
	}

	async getRecord(id: string): Promise<GraphRecord | undefined> {
		const tx = this.core.getTransaction(['records'], 'readonly');
		const store = tx.objectStore('records');

		return new Promise((resolve, reject) => {
			const request = store.get(id);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	}

	async deleteRecord(id: string): Promise<{ message: string }> {
		const tx = this.core.getTransaction(['records', 'relations'], 'readwrite');
		const recordsStore = tx.objectStore('records');
		const relationsStore = tx.objectStore('relations');

		return new Promise((resolve, reject) => {
			recordsStore.delete(id);

			const fromIndex = relationsStore.index('fromId');
			const fromCursorReq = fromIndex.openCursor(IDBKeyRange.only(id));
			fromCursorReq.onsuccess = (e) => {
				const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
				if (cursor) {
					cursor.delete();
					cursor.continue();
				}
			};

			const toIndex = relationsStore.index('toId');
			const toCursorReq = toIndex.openCursor(IDBKeyRange.only(id));
			toCursorReq.onsuccess = (e) => {
				const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
				if (cursor) {
					cursor.delete();
					cursor.continue();
				}
			};

			tx.oncomplete = () => resolve({ message: `Узел ${id} и его связи удалены.` });
			tx.onerror = () => reject(tx.error);
		});
	}

	async createRelation(
		id: string,
		type: string,
		fromId: string,
		toId: string,
		properties: Record<string, unknown> = {},
		group?: string
	): Promise<Relation> {
		const tx = this.core.getTransaction(['relations'], 'readwrite');
		const store = tx.objectStore('relations');

		const relation: Relation = {
			id,
			type,
			fromId,
			toId,
			properties: toPlain(properties),
			group
		};
		return new Promise((resolve, reject) => {
			const request = store.put(relation);
			request.onsuccess = () => resolve(relation);
			request.onerror = () => reject(request.error);
		});
	}

	async getRelation(id: string): Promise<Relation | undefined> {
		const tx = this.core.getTransaction(['relations'], 'readonly');
		const store = tx.objectStore('relations');

		return new Promise((resolve, reject) => {
			const request = store.get(id);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	}

	async updateRelation(relation: Relation): Promise<Relation> {
		const tx = this.core.getTransaction(['relations'], 'readwrite');
		const store = tx.objectStore('relations');

		const plain = toPlain(relation);

		return new Promise((resolve, reject) => {
			const request = store.put(plain);
			request.onsuccess = () => resolve(relation);
			request.onerror = () => reject(request.error);
		});
	}

	async getIncomingRelations(toId: string, typeFilter?: string): Promise<Relation[]> {
		const tx = this.core.getTransaction(['relations'], 'readonly');
		const store = tx.objectStore('relations');
		const index = store.index('toId');

		return new Promise((resolve, reject) => {
			const request = index.getAll(IDBKeyRange.only(toId));
			request.onsuccess = () => {
				let results: Relation[] = request.result;
				if (typeFilter) {
					results = results.filter((rel) => rel.type === typeFilter);
				}
				resolve(results);
			};
			request.onerror = () => reject(request.error);
		});
	}

	async getOutgoingRelations(fromId: string, typeFilter?: string): Promise<Relation[]> {
		const tx = this.core.getTransaction(['relations'], 'readonly');
		const store = tx.objectStore('relations');
		const index = store.index('fromId');

		return new Promise((resolve, reject) => {
			const request = index.getAll(IDBKeyRange.only(fromId));
			request.onsuccess = () => {
				let results: Relation[] = request.result;
				if (typeFilter) {
					results = results.filter((rel) => rel.type === typeFilter);
				}
				resolve(results);
			};
			request.onerror = () => reject(request.error);
		});
	}
}
