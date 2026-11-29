<script lang="ts">
	import type { GraphRecord, PropertySchemaDef } from '$lib/core/types';
	import { getOwnTypeDef, getTypeDef, updateRecord, updateObjectType } from '$lib/stores/graph';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import PropertyEditor from '$lib/components/PropertyEditor.svelte';

	let { record, onReload }: { record: GraphRecord; onReload: () => void } = $props();
	let newFlag = $state('');
	let editProperties = $state<Record<string, unknown>>({});

	const typeDefSchema = $derived(getTypeDef(record.type));

	const flagKeys = $derived(
		Object.entries(editProperties)
			.filter(([, v]) => v === true)
			.map(([k]) => k)
	);

	function normalize(obj: Record<string, unknown>): string {
		const clean: Record<string, unknown> = {};
		for (const [key, value] of Object.entries(obj)) {
			if (value !== undefined) clean[key] = value;
		}
		return JSON.stringify(clean);
	}

	let lastSaved = $state('');

	$effect(() => {
		if (normalize(record.properties) !== lastSaved) {
			lastSaved = normalize(record.properties);
			editProperties = { ...record.properties };
		}
	});

	$effect(() => {
		const current = normalize(editProperties);
		if (current === lastSaved) return;
		const timer = setTimeout(async () => {
			await updateRecord(record.id, { properties: JSON.parse(current) });
			lastSaved = current;
			onReload();
		}, 500);
		return () => clearTimeout(timer);
	});

	async function toggleType(key: string, isType: boolean, def?: Partial<PropertySchemaDef>) {
		const resolved = getTypeDef(record.type);
		const own = getOwnTypeDef(record.type);
		if (!resolved || !own) return;
		await updateObjectType(record.type, {
			properties: {
				...own,
				[key]: { ...(resolved[key] ?? {}), ...(def ?? {}), isType }
			}
		});
		onReload();
	}

	function addFlag() {
		const key = newFlag.trim().toLowerCase();
		if (!key || key in editProperties) return;
		editProperties = { ...editProperties, [key]: true };
		newFlag = '';
	}

	function removeFlag(key: string) {
		const next = { ...editProperties };
		delete next[key];
		editProperties = next;
	}
</script>

<div class="space-y-4">
	<div class="rounded-lg border p-4">
		<div class="mb-3 flex items-center justify-between">
			<span class="text-sm font-semibold">Attributes</span>
		</div>

		{#if flagKeys.length > 0}
			<div class="mb-3 flex flex-wrap gap-2">
				{#each flagKeys as flag (flag)}
					<Badge variant="secondary" class="gap-1">
						{flag}
						<button
							class="ml-1 rounded-full text-muted-foreground hover:text-foreground"
							onclick={() => removeFlag(flag)}
						>
							x
						</button>
					</Badge>
				{/each}
			</div>
		{/if}

		{#if typeDefSchema}
			<PropertyEditor
				schema={typeDefSchema}
				bind:value={editProperties}
				onToggleType={toggleType}
				hiddenKeys={flagKeys}
			/>
		{:else}
			<PropertyEditor bind:value={editProperties} hiddenKeys={flagKeys} />
		{/if}

		<form
			class="mt-3 flex gap-2 border-t pt-3"
			onsubmit={(e) => {
				e.preventDefault();
				addFlag();
			}}
		>
			<Input bind:value={newFlag} placeholder="Add flag..." class="h-8" />
			<Button type="submit" size="sm" variant="outline">Add</Button>
		</form>
	</div>
</div>
