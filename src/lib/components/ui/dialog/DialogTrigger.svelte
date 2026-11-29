<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	let {
		class: className,
		children,
		...restProps
	}: HTMLButtonAttributes & { children?: Snippet } = $props();
</script>

<button class={cn(className)} {...restProps}>
	{@render children?.()}
</button>
