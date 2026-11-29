<script lang="ts">
	import type { PropertySchema, PropertySchemaDef } from '$lib/core/types';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import SelectOrInput from '$lib/components/SelectOrInput.svelte';

	let {
		schema = $bindable(),
		parent = $bindable(''),
		inherited = {},
		parentOptions = []
	}: {
		schema: PropertySchema;
		parent?: string;
		inherited?: PropertySchema;
		parentOptions?: { value: string; label: string }[];
	} = $props();

	const typeOptions = [
		{ value: 'string', label: 'string' },
		{ value: 'number', label: 'number' },
		{ value: 'boolean', label: 'boolean' }
	];

	let newKey = $state('');
	let newDefault = $state('');

	const inheritedEntries = $derived(Object.entries(inherited));

	function setDef(key: string, def: PropertySchemaDef) {
		schema = { ...schema, [key]: def };
	}

	function removeKey(key: string) {
		const rest = { ...schema };
		delete rest[key];
		schema = rest;
	}

	function addKey() {
		if (!newKey.trim()) return;
		let def: PropertySchemaDef = { label: newKey.trim(), type: 'string' };
		if (newDefault.trim()) {
			try {
				def.default = JSON.parse(newDefault);
			} catch {
				def.default = newDefault.trim();
			}
		}
		schema = { ...schema, [newKey.trim()]: def };
		newKey = '';
		newDefault = '';
	}
</script>

<div class="space-y-3">
	<div class="space-y-1">
		<p class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
			Parent type
		</p>
		<SelectOrInput bind:value={parent} options={parentOptions} placeholder="No parent" />
	</div>

	{#if inheritedEntries.length > 0}
		<div class="rounded-md border bg-muted/30 p-2">
			<p class="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
				Inherited
			</p>
			<div class="grid grid-cols-[1fr_5rem_5rem_auto] items-center gap-2 font-mono text-xs">
				{#each inheritedEntries as [key, def] (key)}
					<span class="truncate" title={key}>
						{def.label ? `${key} (${def.label})` : key}
					</span>
					<span class="text-muted-foreground">{def.type ?? 'string'}</span>
					<span class="truncate text-muted-foreground">
						{def.default === undefined ? '' : String(def.default)}
					</span>
					<span class="text-[10px] text-muted-foreground">{key in schema ? 'override' : ''}</span>
				{/each}
			</div>
		</div>
	{/if}

	<div class="space-y-2">
		<div
			class="grid grid-cols-[1fr_5rem_5rem_auto] items-center gap-2 font-mono text-[10px] text-muted-foreground"
		>
			<span>key (label)</span>
			<span>type</span>
			<span>default</span>
			<span></span>
		</div>

		<div class="grid grid-cols-[1fr_5rem_5rem_auto] items-center gap-2">
			{#each Object.entries(schema) as [key, def] (key)}
				<Input
					class="h-8"
					value={def.label ?? ''}
					placeholder={key}
					oninput={(e) => setDef(key, { ...def, label: e.currentTarget.value })}
				/>
				<div class="w-20">
					<SelectOrInput
						value={def.type ?? 'string'}
						options={typeOptions}
						placeholder="type"
						onValueChange={(t) =>
							setDef(key, { ...def, type: t as 'string' | 'number' | 'boolean' })}
					/>
				</div>
				<Input
					class="h-8"
					value={def.default === undefined ? '' : String(def.default)}
					placeholder="-"
					oninput={(e) => {
						const raw = e.currentTarget.value;
						const type = def.type ?? 'string';
						setDef(key, {
							...def,
							default:
								raw === ''
									? undefined
									: type === 'number'
										? Number(raw)
										: type === 'boolean'
											? raw === 'true'
											: raw
						});
					}}
				/>
				<button
					class="text-xs text-muted-foreground hover:text-destructive"
					onclick={() => removeKey(key)}
				>
					x
				</button>
			{/each}
		</div>

		<div class="flex items-center gap-2 border-t pt-2">
			<Input class="h-8" bind:value={newKey} placeholder="new property key" />
			<Input class="h-8 w-32" bind:value={newDefault} placeholder="default (JSON)" />
			<Button size="sm" variant="outline" onclick={addKey}>Add</Button>
		</div>
	</div>
</div>
