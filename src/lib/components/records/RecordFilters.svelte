<script lang="ts">
	import { Input } from '$lib/components/ui/input';

	let {
		filterQuery = $bindable(''),
		suggestions = []
	}: { filterQuery: string; suggestions: string[] } = $props();

	let open = $state(false);
	let rootEl = $state<HTMLDivElement | null>(null);

	const parts = $derived(filterQuery.split(/\s+/));
	const currentToken = $derived(filterQuery.endsWith(' ') ? '' : (parts[parts.length - 1] ?? ''));
	const usedTokens = $derived(
		new Set(parts.slice(0, filterQuery.endsWith(' ') ? parts.length : -1).filter(Boolean))
	);
	const matches = $derived(
		suggestions
			.filter((s) => !usedTokens.has(s))
			.filter((s) => s.toLowerCase().startsWith(currentToken.toLowerCase()))
			.slice(0, 8)
	);

	function apply(value: string) {
		const tokens = filterQuery.trim().split(/\s+/).filter(Boolean);
		if (tokens.length === 0) tokens.push(value);
		else tokens[tokens.length - 1] = value;
		filterQuery = tokens.join(' ') + ' ';
		open = false;
	}

	$effect(() => {
		if (!open) return;
		function onPointerDown(e: PointerEvent) {
			if (rootEl && !rootEl.contains(e.target as Node)) open = false;
		}
		document.addEventListener('pointerdown', onPointerDown);
		return () => document.removeEventListener('pointerdown', onPointerDown);
	});
</script>

<div bind:this={rootEl} class="relative space-y-1">
	<Input
		bind:value={filterQuery}
		placeholder="Filter: type:item fire:* aspect>=5 name:lighthouse"
		onfocus={() => (open = true)}
		oninput={() => (open = true)}
	/>
	{#if open && matches.length > 0}
		<div
			data-testid="filter-suggestions"
			class="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-md border border-input bg-popover p-1 text-popover-foreground shadow-md"
		>
			{#each matches as suggestion (suggestion)}
				<button
					type="button"
					class="flex w-full items-center rounded-sm px-2 py-1.5 text-left font-mono text-sm hover:bg-accent"
					onmousedown={(e) => e.preventDefault()}
					onclick={() => apply(suggestion)}
				>
					{suggestion}
				</button>
			{/each}
		</div>
	{/if}
	<p class="text-xs text-muted-foreground">
		Bare words search all fields. Use <code>type:</code>,
		<code>= != &gt; &gt;= &lt; &lt;=</code>, <code>~</code> (contains), or <code>key:*</code> (exists).
	</p>
</div>
