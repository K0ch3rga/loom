<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		records,
		relations,
		objectTypes,
		loaded,
		initGraph,
		removeRecord,
		addRecord,
		addRelation,
		getRecord,
		getRelationGroups
	} from '$lib/stores/graph';
	import { slugify, uniqueRecordId } from '$lib/helpers';
	import RecordProps from '$lib/components/record-detail/RecordProps.svelte';
	import RecordHeader from '$lib/components/record-detail/RecordHeader.svelte';
	import RelationTabs from '$lib/components/record-detail/RelationTabs.svelte';
	import LinkDialogs from '$lib/components/record-detail/LinkDialogs.svelte';
	import AddGroupDialog from '$lib/components/record-detail/AddGroupDialog.svelte';
	import CreateRecordDialog from '$lib/components/records/CreateRecordDialog.svelte';
	import type { GraphRecord } from '$lib/core/types';
	import { resolve } from '$app/paths';
	import { SvelteSet } from 'svelte/reactivity';
	import { Button } from '$lib/components/ui/button';

	let record = $state<GraphRecord | null>(null);

	let linkDialogOpen = $state(false);
	let groupDialogOpen = $state(false);
	let createDialogOpen = $state(false);

	const recordId = $derived(page.params.id ?? '');

	const existingTypes = $derived($objectTypes.map((t) => t.id));
	const existingRelationTypes = $derived([...new Set($relations.map((r) => r.type))]);
	const existingGroups = $derived([
		...new Set($relations.map((r) => r.group).filter((g): g is string => !!g))
	]);
	const otherRecords = $derived($records.filter((r) => r.id !== recordId));

	const relationGroups = $derived.by(() => {
		void $relations;
		return getRelationGroups(recordId);
	});

	onMount(async () => {
		await initGraph();
		await loadRecord();
	});

	$effect(() => {
		void $relations;
		if (!$loaded) return;
		loadRecord();
	});

	async function loadRecord() {
		const r = await getRecord(recordId);
		if (!r) {
			record = null;
			return;
		}
		record = r;
	}

	async function handleCreateRelated(data: {
		relType: string;
		group?: string;
		relationProps: Record<string, unknown>;
		recordName: string;
		recordType: string;
		recordProps: Record<string, unknown>;
	}) {
		if (!data.recordName || !data.recordType) return;
		const id = uniqueRecordId(
			slugify(data.recordName),
			$records.map((r) => r.id)
		);
		await addRecord(id, data.recordType, { name: data.recordName, ...(data.recordProps ?? {}) });
		const relId = `rel_${recordId}_${id}_${Date.now()}`;
		await addRelation(relId, data.relType, recordId, id, data.relationProps, data.group);
		await loadRecord();
	}

	async function handleLinkExisting(data: {
		relType: string;
		group?: string;
		relationProps: Record<string, unknown>;
		toId: string;
	}) {
		const id = `rel_${recordId}_${data.toId}_${Date.now()}`;
		await addRelation(id, data.relType, recordId, data.toId, data.relationProps, data.group);
		await loadRecord();
	}

	async function handleCreatePrerequisite(data: {
		relType: string;
		group?: string;
		relationProps: Record<string, unknown>;
		recordName: string;
		recordType: string;
		recordProps: Record<string, unknown>;
	}) {
		if (!data.recordName || !data.recordType) return;
		const id = uniqueRecordId(
			slugify(data.recordName),
			$records.map((r) => r.id)
		);
		await addRecord(id, data.recordType, { name: data.recordName, ...(data.recordProps ?? {}) });
		const relId = `rel_${id}_${recordId}_${Date.now()}`;
		await addRelation(relId, data.relType, id, recordId, data.relationProps, data.group);
		await loadRecord();
	}

	async function handleAddIncoming(data: {
		relType: string;
		group?: string;
		relationProps: Record<string, unknown>;
		fromId: string;
	}) {
		const id = `rel_${data.fromId}_${recordId}_${Date.now()}`;
		await addRelation(id, data.relType, data.fromId, recordId, data.relationProps, data.group);
		await loadRecord();
	}

	type GroupRelation = {
		direction: 'outgoing' | 'incoming';
		recordId?: string;
		recordName?: string;
		recordType: string;
		recordProps: Record<string, unknown>;
		relType: string;
		relProps: Record<string, unknown>;
	};

	async function handleCreateGroup(data: { group: string; relations: GroupRelation[] }) {
		const ts = Date.now();
		const created = new SvelteSet<string>();
		for (let i = 0; i < data.relations.length; i++) {
			const r = data.relations[i];
			if (!r.relType) continue;
			let otherId = r.recordId;
			if (!otherId && r.recordName) {
				otherId = uniqueRecordId(slugify(r.recordName), [...$records.map((x) => x.id), ...created]);
				if (!created.has(otherId)) {
					await addRecord(otherId, r.recordType, { name: r.recordName, ...(r.recordProps ?? {}) });
					created.add(otherId);
				}
			}
			if (!otherId) continue;
			const fromId = r.direction === 'incoming' ? otherId : recordId;
			const toId = r.direction === 'incoming' ? recordId : otherId;
			const relId = `rel_${fromId}_${toId}_${ts}_${i}`;
			await addRelation(relId, r.relType, fromId, toId, r.relProps ?? {}, data.group);
		}
		await loadRecord();
	}

	async function handleDelete() {
		await removeRecord(recordId);
		goto(resolve('/records'));
	}

	async function handleCreateRecord(name: string, type: string, props: Record<string, unknown>) {
		const id = uniqueRecordId(
			slugify(name),
			$records.map((r) => r.id)
		);
		await addRecord(id, type, props);
		await goto(resolve(`/records/${id}`));
	}
</script>

<div class="space-y-6">
	{#if record}
		<RecordHeader {record} onDelete={handleDelete} />

		<RecordProps {record} onReload={loadRecord} />

		<RelationTabs
			groups={relationGroups}
			{recordId}
			onAdd={() => (linkDialogOpen = true)}
			onAddGroup={() => (groupDialogOpen = true)}
		/>
	{:else if $loaded}
		<div class="py-16 text-center">
			<h1 class="mb-2 text-2xl font-semibold">Record not found</h1>
			<p class="mb-6 text-muted-foreground">
				There is no record with id <code>{recordId}</code>.
			</p>
			<div class="flex justify-center gap-2">
				<a href={resolve('/records')}
					><Button variant="outline" tabindex="-1">Browse records</Button></a
				>
				<Button onclick={() => (createDialogOpen = true)}>Create "{recordId}"</Button>
			</div>
		</div>
	{/if}
</div>

<CreateRecordDialog
	bind:open={createDialogOpen}
	typeOptions={existingTypes.map((t) => ({ value: t, label: t }))}
	onCreate={handleCreateRecord}
/>

<LinkDialogs
	bind:open={linkDialogOpen}
	{existingTypes}
	{existingRelationTypes}
	{existingGroups}
	{otherRecords}
	{recordId}
	onCreateRelated={handleCreateRelated}
	onCreatePrerequisite={handleCreatePrerequisite}
	onLinkExisting={handleLinkExisting}
	onAddIncoming={handleAddIncoming}
	onClose={() => (linkDialogOpen = false)}
/>

<AddGroupDialog
	bind:open={groupDialogOpen}
	{existingTypes}
	{existingRelationTypes}
	{otherRecords}
	{recordId}
	onCreateGroup={handleCreateGroup}
	onClose={() => (groupDialogOpen = false)}
/>
