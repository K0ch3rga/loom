<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
	import * as Dialog from '$lib/components/ui/dialog';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';

	let {
		open = $bindable(false),
		relTypeOptions,
		recordOptions,
		onCreate
	}: {
		open: boolean;
		relTypeOptions: { value: string; label: string }[];
		recordOptions: { value: string; label: string }[];
		onCreate: (data: { type: string; fromId: string; toId: string }) => Promise<void> | void;
	} = $props();

	let newType = $state('');
	let newFromId = $state('');
	let newToId = $state('');

	$effect(() => {
		if (!open) return;
		newType = '';
		newFromId = '';
		newToId = '';
	});

	async function handleCreate() {
		if (!newType || !newFromId || !newToId) return;
		await onCreate({ type: newType, fromId: newFromId, toId: newToId });
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Create Relation</Dialog.Title>
				<Dialog.Description>Link two records together</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					handleCreate();
				}}
			>
				<div class="space-y-2">
					<Label>Relation type</Label>
					<SelectOrInput
						bind:value={newType}
						options={relTypeOptions}
						placeholder="Select or type a new relation type..."
					/>
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div class="space-y-2">
						<Label>From record</Label>
						<SelectOrInput
							bind:value={newFromId}
							options={recordOptions}
							placeholder="Select or type a record ID..."
						/>
					</div>
					<div class="space-y-2">
						<Label>To record</Label>
						<SelectOrInput
							bind:value={newToId}
							options={recordOptions}
							placeholder="Select or type a record ID..."
						/>
					</div>
				</div>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
					<Button type="submit">Create</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
