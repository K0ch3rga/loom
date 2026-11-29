<script lang="ts">
	import { onMount } from 'svelte';
	import {
		objectTypes,
		records,
		createObjectType,
		updateObjectType,
		deleteObjectType,
		initGraph
	} from '$lib/stores/graph';
	import type { PropertySchema } from '$lib/core/types';
	import { Button } from '$lib/components/ui/button';
	import CreateTypeDialog from '$lib/components/types/CreateTypeDialog.svelte';
	import TypeCard from '$lib/components/types/TypeCard.svelte';

	let dialogOpen = $state(false);

	const recordCounts = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const r of $records) {
			counts[r.type] = (counts[r.type] || 0) + 1;
		}
		return counts;
	});

	onMount(async () => {
		await initGraph();
	});

	async function handleSave(id: string, schema: PropertySchema, parent: string | null) {
		await updateObjectType(id, { properties: schema, parent });
	}
</script>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Types</h1>
			<p class="text-muted-foreground">Define record schemas stored in their own database</p>
		</div>
		<Button onclick={() => (dialogOpen = true)}>Add Type</Button>
		<CreateTypeDialog bind:open={dialogOpen} types={$objectTypes} onCreate={createObjectType} />
	</div>

	{#if $objectTypes.length === 0}
		<div class="py-12 text-center text-muted-foreground">
			No types defined. Add a type to start defining record schemas.
		</div>
	{/if}

	<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
		{#each $objectTypes as type (type.id)}
			<TypeCard
				{type}
				types={$objectTypes}
				count={recordCounts[type.id] ?? 0}
				onSave={handleSave}
				onDelete={deleteObjectType}
			/>
		{/each}
	</div>
</div>
