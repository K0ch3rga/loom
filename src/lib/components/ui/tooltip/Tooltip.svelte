<script lang="ts">
	import { setContext } from 'svelte';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	interface TooltipState {
		isOpen: () => boolean;
		setOpen: (v: boolean) => void;
	}

	let {
		open = $bindable(false),
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLSpanElement> & { open?: boolean; children?: Snippet } = $props();

	setContext<TooltipState>('tooltip', {
		isOpen: () => open,
		setOpen: (v: boolean) => (open = v)
	});
</script>

<span class={cn('relative inline-flex', className)} {...restProps}>
	{@render children?.()}
</span>
