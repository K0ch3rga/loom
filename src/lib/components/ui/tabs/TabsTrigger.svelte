<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	let {
		ref,
		class: className,
		value,
		children,
		...restProps
	}: HTMLButtonAttributes & { value?: string; children?: Snippet } = $props();
	void value;
	void ref;
</script>

<button
	class={cn(
		'inline-flex items-center justify-center rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap ring-offset-background transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow',
		className
	)}
	role="tab"
	{...restProps}
>
	{@render children?.()}
</button>
