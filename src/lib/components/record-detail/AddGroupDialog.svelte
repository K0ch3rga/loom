<script lang="ts">
	import type { GraphRecord } from '$lib/core/types';
	import { recordName } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';
	import PropertyEditor from '$lib/components/PropertyEditor.svelte';
	import { ChevronRight, Plus, Trash2 } from '@lucide/svelte';
	import * as Dialog from '$lib/components/ui/dialog';

	type Direction = 'outgoing' | 'incoming';

	type GroupRelationRow = {
		direction: Direction;
		recordSelection: string;
		recordType: string;
		recordProps: Record<string, unknown>;
		relType: string;
		relProps: Record<string, unknown>;
		typePropsOpen: boolean;
		relPropsOpen: boolean;
		open: boolean;
	};

	type GroupRelation = {
		direction: Direction;
		recordId?: string;
		recordName?: string;
		recordType: string;
		recordProps: Record<string, unknown>;
		relType: string;
		relProps: Record<string, unknown>;
	};

	let {
		open = $bindable(false),
		existingTypes,
		existingRelationTypes,
		otherRecords,
		recordId,
		onCreateGroup,
		onClose
	}: {
		open: boolean;
		existingTypes: string[];
		existingRelationTypes: string[];
		otherRecords: GraphRecord[];
		recordId: string;
		onCreateGroup: (data: { group: string; relations: GroupRelation[] }) => void;
		onClose: () => void;
	} = $props();

	const relationTypeOptions = $derived(existingRelationTypes.map((t) => ({ value: t, label: t })));
	const recordTypeOptions = $derived(existingTypes.map((t) => ({ value: t, label: t })));
	const recordOptions = $derived(otherRecords.map((r) => ({ value: r.id, label: recordName(r) })));

	let groupName = $state('');
	let rows = $state<GroupRelationRow[]>([]);
	let error = $state('');

	function defaultRow(): GroupRelationRow {
		return {
			direction: 'outgoing',
			recordSelection: '',
			recordType: 'item',
			recordProps: {},
			relType: '',
			relProps: {},
			typePropsOpen: false,
			relPropsOpen: false,
			open: true
		};
	}

	function rowLabel(row: GroupRelationRow): string {
		const sel = row.recordSelection.trim();
		if (!sel) return '\u2014';
		const existing = otherRecords.find((r) => r.id.toLowerCase() === sel.toLowerCase());
		return existing ? recordName(existing) : `"${sel}"`;
	}

	$effect(() => {
		if (!open) return;
		groupName = '';
		rows = [defaultRow()];
		error = '';
	});

	function isNewRow(row: GroupRelationRow) {
		const sel = row.recordSelection.trim();
		return !!sel && !otherRecords.some((r) => r.id.toLowerCase() === sel.toLowerCase());
	}

	function addRow() {
		rows = [...rows, defaultRow()];
	}

	function removeRow(i: number) {
		rows = rows.filter((_, idx) => idx !== i);
	}

	function submit() {
		const group = groupName.trim();
		if (!group) {
			error = 'Group name is required.';
			return;
		}
		const relations: GroupRelation[] = [];
		for (const row of rows) {
			const sel = row.recordSelection.trim();
			if (!sel || !row.relType.trim()) continue;
			if (sel.toLowerCase() === recordId.toLowerCase()) {
				error = `Relation ${relations.length + 1}: this record cannot link to itself.`;
				return;
			}
			const existing = otherRecords.find((r) => r.id.toLowerCase() === sel.toLowerCase());
			relations.push({
				direction: row.direction,
				recordId: existing?.id,
				recordName: existing ? undefined : sel,
				recordType: row.recordType,
				recordProps: row.recordProps,
				relType: row.relType,
				relProps: row.relProps
			});
		}
		if (relations.length === 0) {
			error = 'Add at least one complete relation.';
			return;
		}
		onCreateGroup({ group, relations });
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content class="max-h-[90vh] overflow-y-auto">
			<Dialog.Header>
				<Dialog.Title>Add Relation Group</Dialog.Title>
				<Dialog.Description>
					Create several relations at once, all tagged with the same group.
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
					<Label>Group name</Label>
					<Input bind:value={groupName} placeholder="e.g. lighthouse_keeper" />
				</div>

				<div class="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
					{#each rows as row, i (row)}
						<div class="overflow-hidden rounded-md border">
							<div class="flex items-center justify-between gap-2 border-b p-1 pl-1">
								<button
									type="button"
									class="flex flex-1 cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-left text-sm font-medium hover:bg-muted/50"
									onclick={() => (row.open = !row.open)}
								>
									<ChevronRight
										class="size-4 shrink-0 transition-transform {row.open ? 'rotate-90' : ''}"
									/>
									<span>Relation {i + 1}</span>
									{#if row.recordSelection.trim() || row.relType.trim()}
										<span class="truncate text-xs font-normal text-muted-foreground">
											{row.direction === 'outgoing' ? '→' : '←'}
											{rowLabel(row)}
											{row.relType.trim() ? ` : ${row.relType.trim()}` : ''}
										</span>
									{:else}
										<span class="text-xs font-normal text-muted-foreground">Empty relation</span>
									{/if}
								</button>
								<button
									type="button"
									class="mr-1 shrink-0 cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted/50 hover:text-destructive"
									title="Remove relation"
									onclick={() => removeRow(i)}
								>
									<Trash2 class="size-4" />
								</button>
							</div>

							{#if row.open}
								<div class="space-y-3 p-3">
									<div class="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
										<button
											type="button"
											class:bg-background={row.direction === 'outgoing'}
											class:shadow-sm={row.direction === 'outgoing'}
											class:font-medium={row.direction === 'outgoing'}
											class="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
											onclick={() => (row.direction = 'outgoing')}
										>
											Outgoing
										</button>
										<button
											type="button"
											class:bg-background={row.direction === 'incoming'}
											class:shadow-sm={row.direction === 'incoming'}
											class:font-medium={row.direction === 'incoming'}
											class="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
											onclick={() => (row.direction = 'incoming')}
										>
											Incoming
										</button>
									</div>

									<div class="space-y-2">
										<Label>Record</Label>
										<SelectOrInput
											bind:value={row.recordSelection}
											options={recordOptions}
											placeholder="Select a record or type a new name..."
										/>
										{#if isNewRow(row)}
											<p class="text-xs text-muted-foreground">
												New record will be created ({row.recordType}).
											</p>
										{/if}
									</div>

									<div class="space-y-2">
										<Label>Relation type</Label>
										<SelectOrInput
											bind:value={row.relType}
											options={relationTypeOptions}
											placeholder="Select or type a new relation type..."
										/>
									</div>

									{#if isNewRow(row)}
										<div class="space-y-2">
											<button
												type="button"
												class="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
												onclick={() => (row.typePropsOpen = !row.typePropsOpen)}
											>
												<ChevronRight
													class="size-4 transition-transform {row.typePropsOpen ? 'rotate-90' : ''}"
												/>
												<span>Record type & property</span>
											</button>
											{#if row.typePropsOpen}
												<div class="space-y-3 rounded-md border p-3">
													<div class="space-y-2">
														<Label>Record type</Label>
														<SelectOrInput
															bind:value={row.recordType}
															options={recordTypeOptions}
															placeholder="Select or type a new record type..."
														/>
													</div>
													<div class="space-y-2">
														<Label>Object properties</Label>
														<PropertyEditor bind:value={row.recordProps} />
													</div>
												</div>
											{/if}
										</div>
									{/if}

									<div class="space-y-2">
										<button
											type="button"
											class="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
											onclick={() => (row.relPropsOpen = !row.relPropsOpen)}
										>
											<ChevronRight
												class="size-4 transition-transform {row.relPropsOpen ? 'rotate-90' : ''}"
											/>
											<span>Relation properties</span>
											{#if Object.keys(row.relProps).length > 0}
												<span class="text-xs text-muted-foreground"
													>({Object.keys(row.relProps).length})</span
												>
											{/if}
										</button>
										{#if row.relPropsOpen}
											<PropertyEditor bind:value={row.relProps} />
										{/if}
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>

				<Button type="button" variant="outline" class="w-full" onclick={addRow}>
					<Plus class="size-4" /> Add relation
				</Button>

				{#if error}
					<p class="text-xs text-destructive">{error}</p>
				{/if}

				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={onClose}>Cancel</Button>
					<Button type="submit">Create Group ({rows.length})</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
