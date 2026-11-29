<script lang="ts">
	import type { GraphRecord } from '$lib/core/types';
	import { recordName } from '$lib/helpers';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$app/paths';

	let {
		record,
		onDelete,
		onFilterType,
		onFilterFlag
	}: {
		record: GraphRecord;
		onDelete: (id: string) => void;
		onFilterType?: (type: string) => void;
		onFilterFlag?: (key: string) => void;
	} = $props();

	const flags = $derived(
		Object.entries(record.properties ?? {})
			.filter(([, v]) => v === true)
			.map(([k]) => k)
	);
	const valueProps = $derived(
		Object.entries(record.properties ?? {}).filter(([, v]) => v !== true)
	);
</script>

<Card.Root class="relative transition-colors hover:border-foreground/20">
	<Card.Header>
		<div class="flex items-start justify-between">
			<div>
				<Card.Title class="text-base">{recordName(record)}</Card.Title>
				<Card.Description>
					<Badge
						variant="outline"
						class="relative z-10 mt-1 cursor-pointer hover:bg-accent"
						role="button"
						tabindex={0}
						onclick={() => onFilterType?.(record.type)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') onFilterType?.(record.type);
						}}
					>
						{record.type}
					</Badge>
					{#if record.properties.name as string}
						<span class="ml-2 text-xs text-muted-foreground">{record.id}</span>
					{/if}
				</Card.Description>
			</div>
			<Button variant="ghost" size="sm" class="relative z-10" onclick={() => onDelete(record.id)}
				>×</Button
			>
		</div>
	</Card.Header>
	<Card.Content>
		{#if flags.length > 0}
			<div class="mb-2 flex flex-wrap gap-1">
				{#each flags as flag (flag)}
					<Badge
						variant="secondary"
						class="relative z-10 cursor-pointer text-xs hover:bg-secondary/60"
						role="button"
						tabindex={0}
						onclick={() => onFilterFlag?.(flag)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') onFilterFlag?.(flag);
						}}
					>
						{flag}
					</Badge>
				{/each}
			</div>
		{/if}
		{#if valueProps.length > 0}
			<div class="text-xs text-muted-foreground">
				{#each valueProps as [key, value] (key)}
					<div class="flex justify-between">
						<span>{key}:</span>
						<span class="font-mono">{JSON.stringify(value)}</span>
					</div>
				{/each}
			</div>
		{:else if flags.length === 0}
			<p class="text-xs text-muted-foreground">No attributes</p>
		{/if}
	</Card.Content>
	<Card.Footer>
		<a
			href={resolve(`/records/${record.id}`)}
			class="absolute inset-0 rounded-xl"
			aria-label="View {recordName(record)}"
		></a>
	</Card.Footer>
</Card.Root>
