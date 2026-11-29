<script lang="ts">
	import type { ObjectType, PropertySchema } from '$lib/core/types';
	import { descendantIds, resolveTypeSchema } from '$lib/core/typeSchema';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import TypeSchemaEditor from '$lib/components/TypeSchemaEditor.svelte';

	let {
		type,
		types,
		count,
		onSave,
		onDelete
	}: {
		type: ObjectType;
		types: ObjectType[];
		count: number;
		onSave: (id: string, schema: PropertySchema, parent: string | null) => Promise<void> | void;
		onDelete: (id: string) => Promise<void> | void;
	} = $props();

	let editing = $state(false);
	let editSchema = $state<PropertySchema>({});
	let editParent = $state('');

	const resolved = $derived(resolveTypeSchema(type.id, types));
	const inheritedKeys = $derived(
		new Set(Object.keys(resolved).filter((key) => !(key in type.properties)))
	);
	const parentOptions = $derived.by(() => {
		const blocked = descendantIds(type.id, types);
		return [
			{ value: '', label: 'None (no parent)' },
			...types
				.filter((t) => t.id !== type.id && !blocked.has(t.id))
				.map((t) => ({ value: t.id, label: t.id }))
		];
	});
	const editInherited = $derived(editParent ? resolveTypeSchema(editParent, types) : {});

	function startEdit() {
		editing = true;
		editSchema = { ...type.properties };
		editParent = type.parent ?? '';
	}

	async function save() {
		const parent = types.some((t) => t.id === editParent) ? editParent : null;
		await onSave(type.id, editSchema, parent);
		editing = false;
	}
</script>

<Card.Root>
	<Card.Header>
		<div class="flex items-start justify-between">
			<div>
				<Card.Title class="text-base">{type.id}</Card.Title>
				<Card.Description>
					<Badge variant="outline" class="mt-1">{count} record{count === 1 ? '' : 's'}</Badge>
					{#if type.parent}
						<p class="mt-1 text-xs text-muted-foreground">
							inherits <span class="font-medium text-foreground">{type.parent}</span>
						</p>
					{/if}
				</Card.Description>
			</div>
			<Button variant="ghost" size="sm" onclick={() => onDelete(type.id)}>×</Button>
		</div>
	</Card.Header>
	<Card.Content>
		{#if editing}
			<TypeSchemaEditor
				bind:schema={editSchema}
				bind:parent={editParent}
				inherited={editInherited}
				{parentOptions}
			/>
			<div class="mt-3 flex gap-2">
				<Button size="sm" onclick={save}>Save</Button>
				<Button size="sm" variant="outline" onclick={() => (editing = false)}>Cancel</Button>
			</div>
		{:else}
			{#if Object.keys(resolved).length > 0}
				<div class="flex flex-wrap gap-x-4 gap-y-1">
					{#each Object.entries(resolved) as [key, def] (key)}
						<span class="text-xs {inheritedKeys.has(key) ? 'text-muted-foreground' : ''}">
							<code class="font-medium {inheritedKeys.has(key) ? '' : 'text-foreground'}"
								>{key}</code
							>
							<span class="text-muted-foreground">: {def.type ?? 'string'}</span>
							{#if inheritedKeys.has(key)}
								<span class="text-[10px]"> (inherited)</span>
							{/if}
						</span>
					{/each}
				</div>
			{:else}
				<p class="text-xs text-muted-foreground">No schema properties defined</p>
			{/if}
			<button class="mt-2 text-xs text-primary hover:underline" onclick={startEdit}>
				edit schema
			</button>
		{/if}
	</Card.Content>
</Card.Root>
