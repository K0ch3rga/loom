export interface GraphRecord {
	id: string;
	type: string;
	properties: Record<string, unknown>;
	updatedAt: number;
}

export interface Relation {
	id: string;
	type: string;
	fromId: string;
	toId: string;
	properties: Record<string, unknown>;
	group?: string;
}

export interface PropertySchemaDef {
	label?: string;
	type?: 'string' | 'number' | 'boolean';
	default?: unknown;
	isType?: boolean;
}

export type PropertySchema = Record<string, PropertySchemaDef>;

export interface ObjectType {
	id: string;
	parent?: string;
	properties: PropertySchema;
	updatedAt?: number;
}
