<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { getContext } from 'svelte';
	import { cn } from '$lib/utils';

	interface TooltipState {
		isOpen: () => boolean;
		setOpen: (v: boolean) => void;
	}

	const tooltip = getContext<TooltipState>('tooltip');
	const isOpen = $derived(tooltip.isOpen());

	const sideClass = {
		top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
		bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
		left: 'right-full top-1/2 -translate-y-1/2 mr-2',
		right: 'left-full top-1/2 -translate-y-1/2 ml-2'
	};

	let {
		side = 'top',
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLSpanElement> & {
		side?: keyof typeof sideClass;
		children?: Snippet;
	} = $props();
</script>

{#if isOpen}
	<span
		class={cn(
			'pointer-events-none absolute z-50 inline-flex animate-in items-center rounded-md bg-popover px-3 py-1.5 text-xs whitespace-nowrap text-popover-foreground shadow-md fade-in-0 zoom-in-95',
			sideClass[side],
			className
		)}
		role="tooltip"
		{...restProps}
	>
		{@render children?.()}
	</span>
{/if}
