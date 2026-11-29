<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { getContext } from 'svelte';
	import { cn } from '$lib/utils';

	interface TooltipState {
		isOpen: () => boolean;
		setOpen: (v: boolean) => void;
	}

	const tooltip = getContext<TooltipState>('tooltip');

	let {
		type = 'button',
		class: className,
		children,
		...restProps
	}: HTMLButtonAttributes & { children?: Snippet } = $props();
</script>

<button
	class={cn(className)}
	{type}
	onmouseenter={() => tooltip.setOpen(true)}
	onmouseleave={() => tooltip.setOpen(false)}
	onfocus={() => tooltip.setOpen(true)}
	onblur={() => tooltip.setOpen(false)}
	{...restProps}
>
	{@render children?.()}
</button>
