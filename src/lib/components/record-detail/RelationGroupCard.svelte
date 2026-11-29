<script lang="ts">
	import type { RelationLink } from '$lib/stores/graph';
	import type { Relation } from '$lib/core/types';
	import { recordName, relationStatParts } from '$lib/helpers';
	import { Eye, Pencil } from '@lucide/svelte';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import RelationEditor from '$lib/components/record-detail/RelationEditor.svelte';
	import RecordObservationDialog from '$lib/components/record-detail/RecordObservationDialog.svelte';
	import { resolve } from '$app/paths';

	let { title, recordId, links }: { title: string; recordId: string; links: RelationLink[] } =
		$props();

	let editingRel = $state<Relation | null>(null);
	let editorOpen = $state(false);
	let observeOpen = $state(false);

	const requires = $derived(links.filter((l) => l.rel.toId === recordId));
	const produces = $derived(links.filter((l) => l.rel.fromId === recordId));
	const related = $derived(
		links.filter((l) => l.rel.fromId !== recordId && l.rel.toId !== recordId)
	);
	const groupRelations = $derived(links.map((l) => l.rel));
	const attempts = $derived(
		groupRelations.reduce((max, r) => Math.max(max, Number(r.properties.attempts) || 0), 0)
	);
	const outcomeStats = $derived(
		links
			.filter((l) => l.rel.properties.attempts !== undefined)
			.map((l) => {
				const successes = Number(l.rel.properties.successes) || 0;
				return {
					id: l.rel.id,
					name: recordName(l.to),
					successes,
					pct: attempts > 0 ? Math.round((successes / attempts) * 100) : 0
				};
			})
	);

	function openEditor(rel: Relation) {
		editingRel = rel;
		editorOpen = true;
	}
</script>

<Card.Root class="overflow-hidden">
	<Card.Header class="space-y-1.5 p-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex min-w-0 items-center gap-2">
				{#if links[0]?.rel.group}
					<a
						href={resolve(`/groups/${encodeURIComponent(links[0].rel.group)}`)}
						class="text-sm font-medium underline-offset-2 hover:underline"
					>
						{title}
					</a>
				{:else}
					<span class="text-sm font-medium">{title}</span>
				{/if}
				<Badge variant="outline" class="text-[10px]">{links.length} linked</Badge>
			</div>
			{#if produces.length > 0}
				<Button
					variant="outline"
					size="sm"
					class="h-7 gap-1 text-xs"
					onclick={() => (observeOpen = true)}
				>
					<Eye class="size-3.5" /> Record observation
				</Button>
			{/if}
		</div>
		{#if attempts > 0}
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
				<span>{attempts} attempt{attempts === 1 ? '' : 's'}</span>
				{#each outcomeStats as stat (stat.id)}
					<span>
						<span class="font-medium text-foreground">{stat.name}</span>
						{stat.successes}/{attempts} ({stat.pct}%)
					</span>
				{/each}
			</div>
		{/if}
	</Card.Header>
	<Card.Content class="px-4 pt-0 pb-4">
		<div class="rounded-md border p-2">
			{#if requires.length > 0}
				<p class="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
					Incoming
				</p>
				{#each requires as { rel, from } (rel.id)}
					<div class="flex items-start justify-between gap-2">
						<a
							href={resolve(`/records/${from.id}`)}
							class="text-sm font-medium underline-offset-2 hover:underline"
						>
							{recordName(from)}
						</a>
						<div class="flex flex-1 items-center gap-2">
							<span class="flex-1 border-t border-dashed border-muted-foreground/30"></span>
							<span class="text-xs text-muted-foreground">{rel.type}</span>
						</div>
						<button
							class="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
							title="Edit relation"
							onclick={() => openEditor(rel)}
						>
							<Pencil class="size-3.5" />
						</button>
					</div>
					{@const parts = relationStatParts(rel)}
					{#if parts.length > 0}
						<div class="mb-1 flex flex-wrap gap-1 pl-0.5">
							{#each parts as part (part)}
								<span class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
									>{part}</span
								>
							{/each}
						</div>
					{/if}
				{/each}
			{/if}
			{#if produces.length > 0}
				{#if requires.length > 0}<div class="my-1 border-t"></div>{/if}
				<p class="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
					Outgoing
				</p>
				{#each produces as { rel, to } (rel.id)}
					<div class="flex items-start justify-between gap-2">
						<button
							class="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
							title="Edit relation"
							onclick={() => openEditor(rel)}
						>
							<Pencil class="size-3.5" />
						</button>
						<div class="flex flex-1 items-center gap-2">
							<span class="text-xs text-muted-foreground">{rel.type}</span>
							<span class="flex-1 border-t border-dashed border-muted-foreground/30"></span>
						</div>
						<a
							href={resolve(`/records/${to.id}`)}
							class="text-sm font-medium underline-offset-2 hover:underline"
						>
							{recordName(to)}
						</a>
					</div>
					{@const parts = relationStatParts(rel)}
					{#if parts.length > 0}
						<div class="mb-1 flex flex-wrap justify-end gap-1">
							{#each parts as part (part)}
								<span class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
									>{part}</span
								>
							{/each}
						</div>
					{/if}
				{/each}
			{/if}
			{#if related.length > 0}
				{#if requires.length > 0 || produces.length > 0}<div class="my-1 border-t"></div>{/if}
				<p class="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
					Related
				</p>
				{#each related as { rel, from, to } (rel.id)}
					<div class="flex items-center justify-between gap-2">
						<a
							href={resolve(`/records/${from.id}`)}
							class="text-sm font-medium underline-offset-2 hover:underline"
						>
							{recordName(from)}
						</a>
						<span class="text-xs text-muted-foreground">{rel.type}</span>
						<a
							href={resolve(`/records/${to.id}`)}
							class="text-sm font-medium underline-offset-2 hover:underline"
						>
							{recordName(to)}
						</a>
						<button
							class="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
							title="Edit relation"
							onclick={() => openEditor(rel)}
						>
							<Pencil class="size-3.5" />
						</button>
					</div>
					{@const parts = relationStatParts(rel)}
					{#if parts.length > 0}
						<div class="mb-1 flex flex-wrap gap-1">
							{#each parts as part (part)}
								<span class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
									>{part}</span
								>
							{/each}
						</div>
					{/if}
				{/each}
			{/if}
			{#if requires.length === 0 && produces.length === 0 && related.length === 0}
				<p class="text-xs text-muted-foreground">No links.</p>
			{/if}
		</div>
	</Card.Content>
</Card.Root>

{#if editingRel}
	<RelationEditor bind:open={editorOpen} relation={editingRel} />
{/if}

<RecordObservationDialog
	bind:open={observeOpen}
	outcomes={produces}
	{groupRelations}
	onClose={() => (observeOpen = false)}
/>
