<script lang="ts">
	import { onMount } from 'svelte';
	import {
		records,
		relations,
		initGraph,
		addRecord,
		addRelation,
		getAllRelationGroups
	} from '$lib/stores/graph';
	import { recordName, slugify, uniqueRecordId } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';
	import CreateRelationDialog from '$lib/components/relations/CreateRelationDialog.svelte';
	import RelationTable from '$lib/components/relations/RelationTable.svelte';
	import { resolve } from '$app/paths';

	let filterType = $state('');
	let dialogOpen = $state(false);

	const existingRelTypes = $derived([...new Set($relations.map((r) => r.type))]);
	const relTypeOptions = $derived(existingRelTypes.map((t) => ({ value: t, label: t })));
	const recordOptions = $derived(
		$records.map((r) => ({ value: r.id, label: `${recordName(r)} (${r.type})` }))
	);

	const filteredRelations = $derived(
		filterType ? $relations.filter((r) => r.type === filterType) : $relations
	);

	const relationGroups = $derived.by(() => {
		void $relations;
		return getAllRelationGroups().filter((g) => g.group);
	});

	onMount(async () => {
		await initGraph();
	});

	async function resolveRecord(sel: string) {
		const existing = $records.find((r) => r.id.toLowerCase() === sel.toLowerCase());
		if (existing) return existing.id;
		const id = uniqueRecordId(
			slugify(sel),
			$records.map((r) => r.id)
		);
		await addRecord(id, 'item', { name: sel.trim() });
		return id;
	}

	async function handleCreate(data: { type: string; fromId: string; toId: string }) {
		const fromId = await resolveRecord(data.fromId);
		const toId = await resolveRecord(data.toId);
		const id = `rel_${fromId}_${toId}_${Date.now()}`;
		await addRelation(id, data.type, fromId, toId);
	}
</script>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Relations</h1>
			<p class="text-muted-foreground">Manage edges between records</p>
		</div>
		<Button onclick={() => (dialogOpen = true)}>Add Relation</Button>
		<CreateRelationDialog
			bind:open={dialogOpen}
			{relTypeOptions}
			{recordOptions}
			onCreate={handleCreate}
		/>
	</div>

	<div class="flex items-center gap-2">
		<SelectOrInput
			bind:value={filterType}
			options={[{ value: '', label: 'All types' }, ...relTypeOptions]}
			placeholder="Filter by relation type..."
		/>
	</div>

	{#if relationGroups.length > 0}
		<Card.Root>
			<Card.Header>
				<Card.Title class="text-base">Relation groups</Card.Title>
				<Card.Description>High-order groups spanning multiple relations</Card.Description>
			</Card.Header>
			<Card.Content>
				<div class="flex flex-wrap gap-2">
					{#each relationGroups as g (g.group)}
						<a href={resolve(`/groups/${encodeURIComponent(g.group ?? '')}`)}>
							<Badge variant="secondary" class="gap-1">
								{g.group}
								<span class="text-[10px] text-muted-foreground">{g.links.length}</span>
							</Badge>
						</a>
					{/each}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	<RelationTable relations={filteredRelations} />
</div>
