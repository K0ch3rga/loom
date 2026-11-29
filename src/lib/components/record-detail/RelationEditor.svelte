<script lang="ts">
	import type { Relation } from '$lib/core/types';
	import { relations, updateRelation } from '$lib/stores/graph';
	import { Button } from '$lib/components/ui/button';
	import { Label } from '$lib/components/ui/label';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';
	import PropertyEditor from '$lib/components/PropertyEditor.svelte';
	import * as Dialog from '$lib/components/ui/dialog';

	let { open = $bindable(false), relation }: { open: boolean; relation: Relation } = $props();

	const relationTypeOptions = $derived(
		[...new Set($relations.map((r) => r.type))].map((t) => ({ value: t, label: t }))
	);
	const groupOptions = $derived(
		[...new Set($relations.map((r) => r.group).filter((g): g is string => !!g))]
			.sort()
			.map((g) => ({ value: g, label: g }))
	);

	let relType = $state('');
	let relGroup = $state('');
	let relProps = $state<Record<string, unknown>>({});

	$effect(() => {
		if (!open) return;
		relType = relation.type;
		relGroup = relation.group ?? '';
		relProps = { ...relation.properties };
	});

	async function handleSave() {
		await updateRelation({
			...relation,
			type: relType,
			group: relGroup || undefined,
			properties: relProps
		});
		open = false;
	}
</script>

<Dialog.Root bind:open>
	{#if open}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Edit Relation</Dialog.Title>
				<Dialog.Description>{relation.id}</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					handleSave();
				}}
			>
				<div class="space-y-2">
					<Label>Relation type</Label>
					<SelectOrInput
						bind:value={relType}
						options={relationTypeOptions}
						placeholder="Select or type a new relation type..."
					/>
				</div>
				<div class="space-y-2">
					<div class="flex items-center justify-between">
						<Label>Relation group (optional)</Label>
						{#if relGroup}
							<button
								type="button"
								class="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
								onclick={() => (relGroup = '')}
							>
								Remove from group
							</button>
						{/if}
					</div>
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
					<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
					<Button type="submit">Save</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
