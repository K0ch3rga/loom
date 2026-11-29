export class DatabaseService {
	dbName: string;
	version: number;
	db: IDBDatabase | null = null;

	constructor(dbName = 'GameGraphDB', version = 2) {
		this.dbName = dbName;
		this.version = version;
	}

	connect(): Promise<IDBDatabase> {
		return new Promise((resolve, reject) => {
			const request = indexedDB.open(this.dbName, this.version);

			request.onerror = (event) =>
				reject(`IndexedDB error: ${(event.target as IDBOpenDBRequest).error}`);
			request.onsuccess = (event) => {
				this.db = (event.target as IDBOpenDBRequest).result;
				resolve(this.db);
			};

			request.onupgradeneeded = (event) => {
				const db = (event.target as IDBOpenDBRequest).result;
				const tx = request.transaction;

				if (event.oldVersion < 1) {
					if (!db.objectStoreNames.contains('object_types')) {
						db.createObjectStore('object_types', { keyPath: 'id' });
					}

					if (!db.objectStoreNames.contains('relation_types')) {
						db.createObjectStore('relation_types', { keyPath: 'id' });
					}

					if (!db.objectStoreNames.contains('records')) {
						const recordsStore = db.createObjectStore('records', { keyPath: 'id' });
						recordsStore.createIndex('type', 'type', { unique: false });
					}

					if (!db.objectStoreNames.contains('relations')) {
						const relationsStore = db.createObjectStore('relations', { keyPath: 'id' });

						relationsStore.createIndex('type', 'type', { unique: false });
						relationsStore.createIndex('fromId', 'fromId', { unique: false });
						relationsStore.createIndex('toId', 'toId', { unique: false });

						relationsStore.createIndex('from_and_to', ['fromId', 'toId'], { unique: false });
					}
				}

				if (event.oldVersion >= 1 && event.oldVersion < 2 && tx) {
					const recordsStore = tx.objectStore('records');
					recordsStore.openCursor().onsuccess = (e) => {
						const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
						if (!cursor) return;
						const rec = cursor.value as Record<string, unknown> & { tags?: string[] };
						const props = { ...((rec.properties as Record<string, unknown>) ?? {}) };
						let changed = false;
						if (Array.isArray(rec.tags)) {
							for (const t of rec.tags) {
								if (t && !(t in props)) props[t] = true;
							}
							delete rec.tags;
							changed = true;
						}
						if (changed) {
							rec.properties = props;
							cursor.update(rec);
						}
						cursor.continue();
					};
				}
			};
		});
	}

	getTransaction(
		storeNames: string | string[],
		mode: IDBTransactionMode = 'readonly'
	): IDBTransaction {
		if (!this.db) throw new Error('Database is not initialized. Call connect() before.');
		return this.db.transaction(storeNames, mode);
	}
}
