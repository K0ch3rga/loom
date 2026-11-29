<script lang="ts">
	import type { GraphRecord } from '$lib/core/types';
	import { recordName } from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { resolve } from '$app/paths';

	let { record, onDelete }: { record: GraphRecord; onDelete: () => void } = $props();
</script>

<div class="flex items-center gap-4">
	<a href={resolve('/records')}>
		<Button variant="ghost" size="sm">← Back</Button>
	</a>
	<div class="flex-1">
		<h1 class="text-3xl font-bold tracking-tight">{recordName(record)}</h1>
		<p class="text-muted-foreground">
			<Badge variant="outline">{record.type}</Badge>
			{#if record.properties.name as string}
				<span class="ml-2 text-sm text-muted-foreground">{record.id}</span>
			{/if}
			<span class="ml-2 text-sm">Updated {new Date(record.updatedAt).toLocaleString()}</span>
		</p>
	</div>
	<Button variant="destructive" onclick={onDelete}>Delete</Button>
</div>
