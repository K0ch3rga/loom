<script lang="ts">
	import type { PropertySchema, PropertySchemaDef } from '$lib/core/types';
	import { Shapes } from '@lucide/svelte';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Tooltip from '$lib/components/ui/tooltip';

	let {
		schema,
		value = $bindable(),
		onToggleType,
		hiddenKeys = []
	}: {
		schema?: PropertySchema;
		value: Record<string, unknown>;
		onToggleType?: (
			key: string,
			isType: boolean,
			def?: Partial<PropertySchemaDef>
		) => Promise<void> | void;
		hiddenKeys?: string[];
	} = $props();

	let extraKey = $state('');
	let extraValue = $state('');

	const hidden = $derived(new Set(hiddenKeys));
	const schemaKeys = $derived(schema ? Object.keys(schema).filter((k) => !hidden.has(k)) : []);
	const templateKeys = $derived(schemaKeys.filter((k) => schema?.[k]?.isType));
	const instanceSchemaKeys = $derived(schemaKeys.filter((k) => !schema?.[k]?.isType));
	const extraKeys = $derived(
		Object.keys(value).filter((k) => !hidden.has(k) && (!schema || !(k in schema)))
	);

	function typeFor(key: string): 'string' | 'number' | 'boolean' {
		const def = schema?.[key];
		if (def?.type) return def.type;
		return typeof value[key] === 'number'
			? 'number'
			: typeof value[key] === 'boolean'
				? 'boolean'
				: 'string';
	}

	function currentValue(key: string): string {
		const v = value[key];
		const def = schema?.[key];
		if (v !== undefined && v !== null) {
			return typeof v === 'object' ? JSON.stringify(v) : String(v);
		}
		if (def?.default !== undefined) return String(def.default);
		return '';
	}

	function setValue(key: string, raw: string, type: 'string' | 'number' | 'boolean') {
		if (type === 'number') {
			value = { ...value, [key]: raw === '' ? undefined : Number(raw) };
		} else if (type === 'boolean') {
			value = { ...value, [key]: raw === 'true' ? true : false };
		} else {
			value = { ...value, [key]: raw };
		}
	}

	function addExtra() {
		if (!extraKey.trim()) return;
		let parsed: unknown = extraValue.trim();
		if (extraValue.trim()) {
			try {
				parsed = JSON.parse(extraValue);
			} catch {
				parsed = extraValue.trim();
			}
		}
		value = { ...value, [extraKey.trim()]: parsed };
		extraKey = '';
		extraValue = '';
	}
</script>

{#if templateKeys.length > 0}
	<div class="space-y-2">
		<p class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
			Type properties
		</p>
		{#each templateKeys as key (key)}
			{@const def = schema?.[key] as PropertySchemaDef | undefined}
			{@const type = typeFor(key)}
			<div class="flex items-center gap-2">
				<Label class="w-32 shrink-0 text-xs" for={`prop-${key}`}>
					{def?.label ?? key}
				</Label>
				{#if type === 'boolean'}
					<Input
						id={`prop-${key}`}
						type="checkbox"
						class="h-4 w-4"
						checked={value[key] === true || schema?.[key]?.default === true}
						onchange={(e) => (value = { ...value, [key]: e.currentTarget.checked })}
					/>
				{:else}
					<Input
						id={`prop-${key}`}
						type={type === 'number' ? 'number' : 'text'}
						class="h-8 flex-1"
						value={currentValue(key)}
						oninput={(e) => setValue(key, e.currentTarget.value, type)}
					/>
				{/if}
				{#if onToggleType}
					<Tooltip.Root>
						<Tooltip.Trigger onclick={() => onToggleType(key, !def?.isType)}>
							<Shapes
								class={def?.isType ? 'size-4 text-primary' : 'size-4 text-muted-foreground/50'}
							/>
						</Tooltip.Trigger>
						<Tooltip.Content>
							{def?.isType
								? 'Part of the record type — click to remove'
								: 'Not part of the type — click to add'}
						</Tooltip.Content>
					</Tooltip.Root>
				{:else}
					<Tooltip.Root>
						<Tooltip.Trigger>
							<Shapes class="size-4 text-muted-foreground" />
						</Tooltip.Trigger>
						<Tooltip.Content>Part of the record type</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</div>
		{/each}
	</div>
{/if}

{#if instanceSchemaKeys.length > 0 || extraKeys.length > 0 || !schema}
	<div class="space-y-2">
		{#if schema}
			<p class="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
				Instance properties
			</p>
		{/if}
		{#each instanceSchemaKeys as key (key)}
			{@const def = schema?.[key] as PropertySchemaDef | undefined}
			{@const type = typeFor(key)}
			<div class="flex items-center gap-2">
				<Label class="w-32 shrink-0 text-xs" for={`prop-${key}`}>{def?.label ?? key}</Label>
				{#if type === 'boolean'}
					<Input
						id={`prop-${key}`}
						type="checkbox"
						class="h-4 w-4"
						checked={value[key] === true || schema?.[key]?.default === true}
						onchange={(e) => (value = { ...value, [key]: e.currentTarget.checked })}
					/>
				{:else}
					<Input
						id={`prop-${key}`}
						type={type === 'number' ? 'number' : 'text'}
						class="h-8 flex-1"
						value={currentValue(key)}
						oninput={(e) => setValue(key, e.currentTarget.value, type)}
					/>
				{/if}
				{#if onToggleType}
					<Tooltip.Root>
						<Tooltip.Trigger onclick={() => onToggleType(key, !def?.isType)}>
							<Shapes
								class={def?.isType ? 'size-4 text-primary' : 'size-4 text-muted-foreground/50'}
							/>
						</Tooltip.Trigger>
						<Tooltip.Content>
							{def?.isType
								? 'Part of the record type — click to remove'
								: 'Not part of the type — click to add'}
						</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</div>
		{/each}

		{#each extraKeys as key (key)}
			{@const type = typeFor(key)}
			<div class="flex items-center gap-2">
				<Label class="w-32 shrink-0 text-xs" for={`prop-${key}`}>{key}</Label>
				<Input
					id={`prop-${key}`}
					type={type === 'number' ? 'number' : 'text'}
					class="h-8 flex-1"
					value={typeof value[key] === 'object'
						? JSON.stringify(value[key])
						: String(value[key] ?? '')}
					oninput={(e) => setValue(key, e.currentTarget.value, type)}
				/>
				{#if onToggleType}
					<Tooltip.Root>
						<Tooltip.Trigger onclick={() => onToggleType(key, true, { type })}>
							<Shapes class="size-4 text-muted-foreground/50" />
						</Tooltip.Trigger>
						<Tooltip.Content
							>Not part of the type — click to make it a type property</Tooltip.Content
						>
					</Tooltip.Root>
				{/if}
			</div>
		{/each}
	</div>
{/if}

<div class="mt-3 flex items-center gap-2 border-t pt-2">
	<Input class="h-8" bind:value={extraKey} placeholder="extra key" />
	<Input class="h-8 w-32" bind:value={extraValue} placeholder="value (JSON)" />
	<button class="text-sm text-muted-foreground hover:text-foreground" onclick={addExtra}>Add</button
	>
</div>
