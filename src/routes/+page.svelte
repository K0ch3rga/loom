<script lang="ts">
	import { onMount } from 'svelte';
	import { records, relations, initGraph } from '$lib/stores/graph';
	import { seedDemo } from '$lib/seed';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import StatCard from '$lib/components/dashboard/StatCard.svelte';

	let recordCount = $state(0);
	let relationCount = $state(0);
	let typeDistribution = $state<Record<string, number>>({});
	let seeding = $state(false);

	onMount(async () => {
		await initGraph();
	});

	$effect(() => {
		recordCount = $records.length;
		relationCount = $relations.length;
		const dist: Record<string, number> = {};
		for (const r of $records) {
			dist[r.type] = (dist[r.type] || 0) + 1;
		}
		typeDistribution = dist;
	});

	async function handleSeed() {
		if (seeding) return;
		seeding = true;
		await seedDemo();
		seeding = false;
	}
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-3xl font-bold tracking-tight">Dashboard</h1>
		<p class="text-muted-foreground">Overview of your game graph</p>
	</div>

	<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
		<StatCard title="Records" description="Graph nodes (items, locations, etc.)">
			<div class="text-3xl font-bold">{recordCount}</div>
		</StatCard>

		<StatCard title="Relations" description="Edges between records">
			<div class="text-3xl font-bold">{relationCount}</div>
		</StatCard>

		<StatCard title="Record Types" description="Distribution by type">
			<div class="flex flex-wrap gap-2">
				{#each Object.entries(typeDistribution) as [type, count] (type)}
					<Badge variant="secondary">{type}: {count}</Badge>
				{/each}
				{#if recordCount === 0}
					<p class="text-sm text-muted-foreground">No records yet</p>
				{/if}
			</div>
		</StatCard>
	</div>

	{#if recordCount === 0}
		<Card.Root>
			<Card.Content class="pt-6 text-center">
				<p class="mb-4 text-muted-foreground">No data yet. Load a demo to see how it works.</p>
				<Button onclick={handleSeed} disabled={seeding}>
					{seeding ? 'Seeding...' : 'Load demo data'}
				</Button>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
