<script lang="ts">
	import type { ObjectType, PropertySchema } from '$lib/core/types';
	import { resolveTypeSchema } from '$lib/core/typeSchema';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Dialog from '$lib/components/ui/dialog';
	import TypeSchemaEditor from '$lib/components/TypeSchemaEditor.svelte';

	let {
		open = $bindable(false),
		types,
		onCreate
	}: {
		open: boolean;
		types: ObjectType[];
		onCreate: (id: string, schema: PropertySchema, parent?: string) => Promise<void> | void;
	} = $props();

	let newId = $state('');
	let newParent = $state('');
	let newSchema = $state<PropertySchema>({});

	const parentOptions = $derived([
		{ value: '', label: 'None (no parent)' },
		...types.filter((t) => t.id !== newId.trim()).map((t) => ({ value: t.id, label: t.id }))
	]);
	const inherited = $derived(newParent ? resolveTypeSchema(newParent, types) : {});

	$effect(() => {
		if (!open) return;
		newId = '';
		newParent = '';
		newSchema = {};
	});

	async function handleCreate() {
		const id = newId.trim();
		if (!id) return;
		const parent =
			types.some((t) => t.id === newParent) && newParent !== id ? newParent : undefined;
		await onCreate(id, newSchema, parent);
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Create Record Type</Dialog.Title>
				<Dialog.Description>Define the property schema for a new record type</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					handleCreate();
				}}
			>
				<div class="space-y-2">
					<Label for="id">Type ID</Label>
					<Input id="id" bind:value={newId} placeholder="e.g. item" />
				</div>
				<TypeSchemaEditor
					bind:schema={newSchema}
					bind:parent={newParent}
					{inherited}
					{parentOptions}
				/>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
					<Button type="submit">Create</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
