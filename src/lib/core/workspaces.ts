import { browser } from '$app/environment';

export const DEFAULT_WORKSPACE = 'default';
const STORAGE_KEY = 'loom.workspaces';
const ACTIVE_KEY = 'loom.activeWorkspace';

export interface Workspace {
	id: string;
	name: string;
	createdAt: number;
}

function slugifyWorkspace(name: string): string {
	const slug = name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.replace(/_+/g, '_');
	return slug || DEFAULT_WORKSPACE;
}

function dbNameFor(id: string): string {
	return `GameGraphDB_${id}`;
}

function readList(): Workspace[] {
	if (!browser) return [{ id: DEFAULT_WORKSPACE, name: 'Default', createdAt: 0 }];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [{ id: DEFAULT_WORKSPACE, name: 'Default', createdAt: 0 }];
		const parsed = JSON.parse(raw) as Workspace[];
		if (Array.isArray(parsed) && parsed.length > 0) return parsed;
	} catch {
		// ignore
	}
	return [{ id: DEFAULT_WORKSPACE, name: 'Default', createdAt: 0 }];
}

function writeList(list: Workspace[]) {
	if (!browser) return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function getWorkspaces(): Workspace[] {
	return readList();
}

export function getActiveWorkspaceId(): string {
	if (!browser) return DEFAULT_WORKSPACE;
	try {
		const id = localStorage.getItem(ACTIVE_KEY);
		if (id && getWorkspaces().some((w) => w.id === id)) return id;
	} catch {
		// ignore
	}
	const list = getWorkspaces();
	const id = list[0]?.id ?? DEFAULT_WORKSPACE;
	setActiveWorkspaceId(id);
	return id;
}

export function setActiveWorkspaceId(id: string) {
	if (!browser) return;
	localStorage.setItem(ACTIVE_KEY, id);
}

export function getDbName(id: string = getActiveWorkspaceId()): string {
	return dbNameFor(id);
}

export function createWorkspace(name: string): Workspace {
	const list = getWorkspaces();
	const base = slugifyWorkspace(name);
	let id = base;
	let i = 2;
	while (list.some((w) => w.id === id)) {
		id = `${base}_${i}`;
		i += 1;
	}
	const ws: Workspace = { id, name: name.trim() || id, createdAt: Date.now() };
	list.push(ws);
	writeList(list);
	setActiveWorkspaceId(id);
	return ws;
}

export function renameWorkspace(id: string, name: string): Workspace[] {
	const list = getWorkspaces().map((w) =>
		w.id === id ? { ...w, name: name.trim() || w.name } : w
	);
	writeList(list);
	return list;
}

export function deleteWorkspace(id: string): Workspace[] {
	if (id === DEFAULT_WORKSPACE) return getWorkspaces();
	const list = getWorkspaces().filter((w) => w.id !== id);
	writeList(list);
	if (getActiveWorkspaceId() === id) setActiveWorkspaceId(list[0]?.id ?? DEFAULT_WORKSPACE);
	return list;
}
