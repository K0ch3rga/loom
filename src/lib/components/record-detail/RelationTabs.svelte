<script lang="ts">
	import type { RelationGroup } from '$lib/stores/graph';
	import RelationGroupCard from '$lib/components/record-detail/RelationGroupCard.svelte';
	import { Button } from '$lib/components/ui/button';

	let {
		groups,
		recordId,
		onAdd,
		onAddGroup
	}: {
		groups: RelationGroup[];
		recordId: string;
		onAdd?: () => void;
		onAddGroup?: () => void;
	} = $props();

	function title(g: RelationGroup): string {
		return g.group ?? g.links[0]?.rel.type ?? 'Relation';
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<h2 class="text-sm font-semibold">Relations ({groups.length})</h2>
		<div class="flex items-center gap-2">
			{#if onAddGroup}
				<Button variant="outline" onclick={onAddGroup}>+ Add group</Button>
			{/if}
			{#if onAdd}
				<Button onclick={onAdd}>+ Add Relation</Button>
			{/if}
		</div>
	</div>

	{#if groups.length > 0}
		<div class="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
			{#each groups as g (g.key)}
				<RelationGroupCard title={title(g)} {recordId} links={g.links} />
			{/each}
		</div>
	{:else}
		<p class="text-sm text-muted-foreground">No relations found.</p>
	{/if}
</div>
