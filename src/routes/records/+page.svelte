<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { records, objectTypes, initGraph, addRecord, removeRecord } from '$lib/stores/graph';
	import { matchQuery, slugify, tokenizeQuery, uniqueRecordId } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import RecordCard from '$lib/components/record-detail/RecordCard.svelte';
	import CreateRecordDialog from '$lib/components/records/CreateRecordDialog.svelte';
	import RecordFilters from '$lib/components/records/RecordFilters.svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { resolve } from '$app/paths';

	let filterQuery = $state('');
	let dialogOpen = $state(false);

	const typeOptions = $derived($objectTypes.map((t) => ({ value: t.id, label: t.id })));

	const suggestions = $derived.by(() => {
		const set = new SvelteSet<string>();
		for (const t of $objectTypes) set.add(`type:${t.id}`);
		for (const r of $records) {
			for (const [key, value] of Object.entries(r.properties ?? {})) {
				set.add(key);
				set.add(`${key}:*`);
				const v = typeof value === 'object' ? JSON.stringify(value) : String(value);
				if (v) set.add(`${key}:${/\s/.test(v) ? `"${v}"` : v}`);
			}
		}
		return [...set].sort();
	});

	const filteredRecords = $derived($records.filter((r) => matchQuery(r, filterQuery)));

	onMount(async () => {
		await initGraph();
	});

	function toggleToken(token: string) {
		const tokens = tokenizeQuery(filterQuery);
		const idx = tokens.findIndex((t) => t.toLowerCase() === token.toLowerCase());
		if (idx >= 0) tokens.splice(idx, 1);
		else tokens.push(token);
		filterQuery = tokens.join(' ');
	}

	async function handleCreate(name: string, type: string, props: Record<string, unknown>) {
		const id = uniqueRecordId(
			slugify(name),
			$records.map((r) => r.id)
		);
		await addRecord(id, type, props);
		await goto(resolve(`/records/${id}`));
	}
</script>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Records</h1>
			<p class="text-muted-foreground">Manage graph nodes</p>
		</div>
		<Button onclick={() => (dialogOpen = true)}>Add Record</Button>
		<CreateRecordDialog bind:open={dialogOpen} {typeOptions} onCreate={handleCreate} />
	</div>

	<RecordFilters bind:filterQuery {suggestions} />

	<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
		{#each filteredRecords as record (record.id)}
			<RecordCard
				{record}
				onDelete={removeRecord}
				onFilterType={(t) => toggleToken(`type:${t}`)}
				onFilterFlag={(k) => toggleToken(`${k}:*`)}
			/>
		{:else}
			<div class="col-span-full py-12 text-center text-muted-foreground">
				No records found. Create one to get started.
			</div>
		{/each}
	</div>
</div>
