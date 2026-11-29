<script lang="ts">
	import type { GraphRecord, PropertySchema } from '$lib/core/types';
	import { recordName } from '$lib/helpers';
	import { getTypeDef } from '$lib/stores/graph';
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';
	import PropertyEditor from '$lib/components/PropertyEditor.svelte';
	import { ChevronRight } from '@lucide/svelte';
	import * as Dialog from '$lib/components/ui/dialog';

	type Direction = 'outgoing' | 'incoming';

	let {
		open = $bindable(false),
		existingTypes,
		existingRelationTypes,
		existingGroups,
		otherRecords,
		recordId,
		onCreateRelated,
		onCreatePrerequisite,
		onLinkExisting,
		onAddIncoming,
		onClose
	}: {
		open: boolean;
		existingTypes: string[];
		existingRelationTypes: string[];
		existingGroups: string[];
		otherRecords: GraphRecord[];
		recordId: string;
		onCreateRelated: (data: {
			relType: string;
			group?: string;
			relationProps: Record<string, unknown>;
			recordName: string;
			recordType: string;
			recordProps: Record<string, unknown>;
		}) => void;
		onCreatePrerequisite: (data: {
			relType: string;
			group?: string;
			relationProps: Record<string, unknown>;
			recordName: string;
			recordType: string;
			recordProps: Record<string, unknown>;
		}) => void;
		onLinkExisting: (data: {
			relType: string;
			group?: string;
			relationProps: Record<string, unknown>;
			toId: string;
		}) => void;
		onAddIncoming: (data: {
			relType: string;
			group?: string;
			relationProps: Record<string, unknown>;
			fromId: string;
		}) => void;
		onClose: () => void;
	} = $props();

	const relationTypeOptions = $derived(existingRelationTypes.map((t) => ({ value: t, label: t })));
	const groupOptions = $derived(existingGroups.map((g) => ({ value: g, label: g })));
	const recordTypeOptions = $derived(existingTypes.map((t) => ({ value: t, label: t })));
	const recordOptions = $derived(otherRecords.map((r) => ({ value: r.id, label: recordName(r) })));

	let direction = $state<Direction>('outgoing');
	let relType = $state('');
	let relGroup = $state('');
	let relProps = $state<Record<string, unknown>>({});
	let recordSelection = $state('');
	let recordType = $state('item');
	let recordProps = $state<Record<string, unknown>>({});
	let propsOpen = $state(false);
	let error = $state('');

	const selection = $derived(recordSelection.trim());
	const existingMatch = $derived(
		selection ? otherRecords.find((r) => r.id.toLowerCase() === selection.toLowerCase()) : undefined
	);
	const isNew = $derived(!!selection && !existingMatch);
	const typeSchema = $derived(recordType ? nonEmptyTypeSchema(recordType) : undefined);

	function nonEmptyTypeSchema(typeId: string): PropertySchema | undefined {
		const def = getTypeDef(typeId);
		if (!def || Object.keys(def).length === 0) return undefined;
		return def;
	}

	$effect(() => {
		if (!open) return;
		direction = 'outgoing';
		relType = '';
		relGroup = '';
		relProps = {};
		recordSelection = '';
		recordType = 'item';
		recordProps = {};
		propsOpen = false;
		error = '';
	});

	const description = $derived(
		direction === 'outgoing' ? `Record produced by ${recordId}` : `Record required by ${recordId}`
	);

	function submit() {
		const sel = recordSelection.trim();
		if (!sel) {
			error = 'Select a record or type a new name.';
			return;
		}
		if (sel.toLowerCase() === recordId.toLowerCase()) {
			error = 'This record cannot link to itself.';
			return;
		}
		if (!relType) {
			error = 'Relation type is required.';
			return;
		}
		const base = { relType, group: relGroup || undefined, relationProps: relProps };
		if (existingMatch) {
			if (direction === 'outgoing') onLinkExisting({ ...base, toId: existingMatch.id });
			else onAddIncoming({ ...base, fromId: existingMatch.id });
		} else {
			if (direction === 'outgoing')
				onCreateRelated({ ...base, recordName: sel, recordType, recordProps });
			else onCreatePrerequisite({ ...base, recordName: sel, recordType, recordProps });
		}
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Add Relation</Dialog.Title>
				<Dialog.Description>{description}</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					submit();
				}}
			>
				<div class="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
					<button
						type="button"
						class:bg-background={direction === 'outgoing'}
						class:shadow-sm={direction === 'outgoing'}
						class:font-medium={direction === 'outgoing'}
						class="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
						onclick={() => (direction = 'outgoing')}
					>
						Outgoing
					</button>
					<button
						type="button"
						class:bg-background={direction === 'incoming'}
						class:shadow-sm={direction === 'incoming'}
						class:font-medium={direction === 'incoming'}
						class="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
						onclick={() => (direction = 'incoming')}
					>
						Incoming
					</button>
				</div>

				<div class="space-y-2">
					<Label>Record</Label>
					<SelectOrInput
						bind:value={recordSelection}
						options={recordOptions}
						placeholder="Select a record or type a new name..."
					/>
					{#if isNew}
						<p class="text-xs text-muted-foreground">
							New record "{selection}" will be created ({recordType}).
						</p>
						<div class="space-y-2">
							<button
								type="button"
								class="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
								onclick={() => (propsOpen = !propsOpen)}
							>
								<ChevronRight class="size-4 transition-transform {propsOpen ? 'rotate-90' : ''}" />
								<span>Record type & property</span>
								{#if Object.keys(recordProps).length > 0}
									<span class="text-xs text-muted-foreground"
										>({Object.keys(recordProps).length})</span
									>
								{/if}
							</button>
							{#if propsOpen}
								<div class="space-y-3 rounded-md border p-3">
									<div class="space-y-2">
										<Label>Record type</Label>
										<SelectOrInput
											bind:value={recordType}
											options={recordTypeOptions}
											placeholder="Select or type a new record type..."
										/>
									</div>
									<div class="space-y-2">
										<Label>Object properties</Label>
										<PropertyEditor schema={typeSchema} bind:value={recordProps} />
									</div>
								</div>
							{/if}
						</div>
					{/if}
					{#if error}
						<p class="text-xs text-destructive">{error}</p>
					{/if}
				</div>

				<div class="space-y-2">
					<Label>Relation type</Label>
					<SelectOrInput
						bind:value={relType}
						options={relationTypeOptions}
						placeholder="Select or type a new relation type..."
					/>
				</div>
				<div class="space-y-2">
					<Label>Relation group (optional)</Label>
					<SelectOrInput
						bind:value={relGroup}
						options={groupOptions}
						placeholder="Select or type a group..."
						freeform
					/>
				</div>
				<div class="space-y-2">
					<Label>Relation properties</Label>
					<PropertyEditor bind:value={relProps} />
				</div>

				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={onClose}>Cancel</Button>
					<Button type="submit">Create Relation</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
