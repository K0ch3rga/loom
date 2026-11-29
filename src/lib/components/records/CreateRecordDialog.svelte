<script lang="ts">
	import { getTypeDef } from '$lib/stores/graph';
	import type { PropertySchema } from '$lib/core/types';
	import { ChevronRight } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Dialog from '$lib/components/ui/dialog';
	import PropertyEditor from '$lib/components/PropertyEditor.svelte';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';

	let {
		open = $bindable(false),
		typeOptions,
		onCreate
	}: {
		open: boolean;
		typeOptions: { value: string; label: string }[];
		onCreate: (id: string, type: string, props: Record<string, unknown>) => Promise<void> | void;
	} = $props();

	let newName = $state('');
	let newType = $state('');
	let newProps = $state<Record<string, unknown>>({});
	let propsOpen = $state(false);

	const selectedSchema = $derived(newType ? nonEmptyTypeSchema(newType) : undefined);

	function nonEmptyTypeSchema(typeId: string): PropertySchema | undefined {
		const def = getTypeDef(typeId);
		if (!def || Object.keys(def).length === 0) return undefined;
		return def;
	}

	$effect(() => {
		if (!open) return;
		newName = '';
		newType = '';
		newProps = {};
		propsOpen = false;
	});

	async function handleCreate() {
		if (!newName.trim() || !newType) return;
		await onCreate(newName.trim(), newType, { name: newName.trim(), ...newProps });
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Create Record</Dialog.Title>
				<Dialog.Description>Add a new node to the graph</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					handleCreate();
				}}
			>
				<div class="space-y-2">
					<Label for="name">Name</Label>
					<Input id="name" bind:value={newName} placeholder="e.g. Lighthouse" />
				</div>
				<div class="space-y-2">
					<Label for="type">Type</Label>
					<SelectOrInput
						bind:value={newType}
						options={typeOptions}
						placeholder="Select or type a new record type..."
					/>
				</div>
				{#if selectedSchema}
					<div class="space-y-2">
						<button
							type="button"
							class="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
							onclick={() => (propsOpen = !propsOpen)}
						>
							<ChevronRight class="size-4 transition-transform {propsOpen ? 'rotate-90' : ''}" />
							<span>Properties</span>
							{#if Object.keys(newProps).length > 0}
								<span class="text-xs text-muted-foreground">({Object.keys(newProps).length})</span>
							{/if}
						</button>
						{#if propsOpen}
							<div class="rounded-md border p-3">
								<PropertyEditor schema={selectedSchema} bind:value={newProps} />
							</div>
						{/if}
					</div>
				{/if}
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
					<Button type="submit">Create</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
