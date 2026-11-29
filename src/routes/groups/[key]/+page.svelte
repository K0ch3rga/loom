<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { records, relations, initGraph, getRelationGroup } from '$lib/stores/graph';
	import { recordName, relationValueParts } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { SvelteSet } from 'svelte/reactivity';

	const groupKey = $derived(page.params.key ?? '');

	const group = $derived.by(() => {
		void $relations;
		void $records;
		return getRelationGroup(groupKey);
	});

	const recordsInGroup = $derived.by(() => {
		if (!group) return [];
		const ids = new SvelteSet<string>();
		for (const l of group.links) {
			ids.add(l.from.id);
			ids.add(l.to.id);
		}
		return [...$records.filter((r) => ids.has(r.id))];
	});

	const attempts = $derived(
		group?.links.reduce((max, l) => Math.max(max, Number(l.rel.properties.attempts) || 0), 0) ?? 0
	);

	const outcomeStats = $derived(
		(group?.links ?? [])
			.filter((l) => l.rel.properties.attempts !== undefined)
			.map((l) => {
				const successes = Number(l.rel.properties.successes) || 0;
				return {
					id: l.rel.id,
					name: recordName(l.to),
					fromName: recordName(l.from),
					successes,
					pct: attempts > 0 ? Math.round((successes / attempts) * 100) : 0
				};
			})
	);

	onMount(async () => {
		await initGraph();
	});
</script>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">{groupKey}</h1>
			<p class="text-muted-foreground">Relation group</p>
		</div>
		<Button variant="outline" href={resolve('/relations')}>Back to relations</Button>
	</div>

	{#if group}
		<Card.Root>
			<Card.Header>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<span class="text-sm font-medium">Overview</span>
						<Badge variant="outline" class="text-[10px]">{group.links.length} relations</Badge>
					</div>
				</div>
				{#if attempts > 0}
					<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
						<span>{attempts} attempt{attempts === 1 ? '' : 's'}</span>
						{#each outcomeStats as stat (stat.id)}
							<span>
								<span class="font-medium text-foreground">{stat.fromName} → {stat.name}</span>
								{stat.successes}/{attempts} ({stat.pct}%)
							</span>
						{/each}
					</div>
				{/if}
			</Card.Header>
			<Card.Content>
				<div class="flex flex-wrap gap-2">
					{#each recordsInGroup as rec (rec.id)}
						<a href={resolve(`/records/${rec.id}`)}>
							<Badge variant="secondary">{recordName(rec)}</Badge>
						</a>
					{/each}
				</div>
			</Card.Content>
		</Card.Root>

		<div class="space-y-3">
			<h2 class="text-lg font-semibold">Relations in group</h2>
			<div class="overflow-x-auto rounded-md border">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b bg-muted/50">
							<th class="p-2 text-left font-medium">From</th>
							<th class="p-2 text-left font-medium">Type</th>
							<th class="p-2 text-left font-medium">To</th>
							<th class="p-2 text-left font-medium">Properties</th>
						</tr>
					</thead>
					<tbody>
						{#each group.links as link (link.rel.id)}
							{@const parts = relationValueParts(link.rel)}
							<tr class="border-b">
								<td class="p-2">
									<a href={resolve(`/records/${link.from.id}`)} class="hover:underline">
										{recordName(link.from)}
									</a>
								</td>
								<td class="p-2 text-muted-foreground">{link.rel.type}</td>
								<td class="p-2">
									<a href={resolve(`/records/${link.to.id}`)} class="hover:underline">
										{recordName(link.to)}
									</a>
								</td>
								<td class="p-2">
									<div class="flex flex-wrap gap-1">
										{#if link.rel.properties.attempts !== undefined}
											<span
												class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
											>
												{Number(link.rel.properties.successes) || 0}/{Number(
													link.rel.properties.attempts
												)} ({attempts > 0
													? Math.round(
															((Number(link.rel.properties.successes) || 0) /
																Number(link.rel.properties.attempts)) *
																100
														)
													: 0}%)
											</span>
										{/if}
										{#each parts as part (part)}
											<span class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
												>{part}</span
											>
										{/each}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else}
		<Card.Root>
			<Card.Content class="py-12 text-center text-muted-foreground">
				No relations found for group "{groupKey}".
			</Card.Content>
		</Card.Root>
	{/if}
</div>
