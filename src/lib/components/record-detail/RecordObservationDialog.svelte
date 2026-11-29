<script lang="ts">
	import { get } from 'svelte/store';
	import type { Relation } from '$lib/core/types';
	import type { RelationLink } from '$lib/stores/graph';
	import { relations, updateRelation } from '$lib/stores/graph';
	import { recordName, recordGroupObservation } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Dialog from '$lib/components/ui/dialog';

	let {
		open = $bindable(false),
		outcomes,
		groupRelations,
		onClose
	}: {
		open: boolean;
		outcomes: RelationLink[];
		groupRelations: Relation[];
		onClose?: () => void;
	} = $props();

	type OutcomeRow = { rel: Relation; hit: boolean; qty: string };

	let rows = $state<OutcomeRow[]>([]);

	$effect(() => {
		if (!open) return;
		rows = outcomes.map((o) => ({ rel: o.rel, hit: false, qty: '1' }));
	});

	function chance(rel: Relation): string | null {
		const attempts = Number(rel.properties.attempts);
		const successes = Number(rel.properties.successes) || 0;
		if (!Number.isFinite(attempts) || attempts <= 0) return null;
		return `${((successes / attempts) * 100).toFixed(0)}%`;
	}

	async function submit() {
		const members = groupRelations.map((m) => get(relations).find((r) => r.id === m.id) ?? m);
		const updates = recordGroupObservation(
			members,
			rows.map((row) => ({
				id: row.rel.id,
				hit: row.hit,
				qty: row.hit ? Number(row.qty) : undefined
			}))
		);
		for (const rel of updates) {
			await updateRelation(rel);
		}
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Record observation</Dialog.Title>
				<Dialog.Description>
					Mark which outcomes you got this time. Every listed outcome counts as an attempt; checked
					ones count as a success and update the observed quantity.
				</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					submit();
				}}
			>
				<div class="space-y-2">
					{#each rows as row, i (row.rel.id)}
						<div class="flex items-center gap-3 rounded-md border p-2">
							<input
								id="obs-hit-{row.rel.id}"
								type="checkbox"
								class="size-4 accent-primary"
								bind:checked={row.hit}
							/>
							<Label for="obs-hit-{row.rel.id}" class="min-w-0 flex-1 truncate font-normal">
								{recordName(outcomes[i].to)}
							</Label>
							{#if chance(row.rel)}
								<span class="text-xs text-muted-foreground">{chance(row.rel)}</span>
							{/if}
							<Input
								type="number"
								min="0"
								step="1"
								class="w-20"
								disabled={!row.hit}
								bind:value={row.qty}
							/>
						</div>
					{/each}
				</div>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={onClose}>Cancel</Button>
					<Button type="submit">Record</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
