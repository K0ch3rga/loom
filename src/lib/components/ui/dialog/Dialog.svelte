<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	let {
		open = $bindable(false),
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { open?: boolean; children?: Snippet } = $props();
</script>

<div
	class={cn('fixed inset-0 z-50 flex items-center justify-center', className)}
	hidden={!open}
	{...restProps}
>
	<div class="fixed inset-0 bg-black/80" onclick={() => (open = false)} role="presentation"></div>
	{@render children?.()}
</div>
