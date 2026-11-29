<script lang="ts">
	import { Input } from '$lib/components/ui/input';

	let {
		value = $bindable(''),
		options,
		placeholder = 'Select or type a new value...',
		onValueChange,
		freeform = false
	}: {
		value: string;
		options: { value: string; label: string }[];
		placeholder?: string;
		onValueChange?: (value: string) => void;
		freeform?: boolean;
	} = $props();

	function commit(v: string) {
		value = v;
		onValueChange?.(v);
	}

	let open = $state(false);
	let query = $state(value);
	let highlight = $state(-1);
	let rootEl = $state<HTMLDivElement | null>(null);
	let inputWrapEl = $state<HTMLDivElement | null>(null);
	let popEl = $state<HTMLDivElement | null>(null);
	let pos = $state({ top: 0, left: 0, width: 0 });

	$effect(() => {
		const v = value;
		if (!open) query = v ? (options.find((o) => o.value === v)?.label ?? v) : '';
	});

	const filtered = $derived(
		options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
	);
	const exactMatch = $derived(
		options.some((o) => o.value.toLowerCase() === query.trim().toLowerCase())
	);
	const canCreate = $derived(query.trim().length > 0 && !exactMatch);

	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return {
			destroy() {
				node.remove();
			}
		};
	}

	function syncQuery() {
		query = value;
	}

	function select(option: { value: string; label: string }) {
		commit(option.value);
		query = option.label;
		open = false;
		highlight = -1;
	}

	function create() {
		const v = query.trim();
		if (!v) return;
		commit(v);
		open = false;
		highlight = -1;
	}

	function updatePos() {
		const r = inputWrapEl?.getBoundingClientRect();
		if (!r) return;
		const top = Math.min(r.bottom + 4, Math.max(4, window.innerHeight - 240));
		const left = Math.max(4, Math.min(r.left, window.innerWidth - r.width - 4));
		pos = { top, left, width: r.width };
	}

	function onKeydown(e: KeyboardEvent) {
		if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
			open = true;
		}
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			const count = canCreate ? filtered.length + 1 : filtered.length;
			highlight = (highlight + 1) % count;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			const count = canCreate ? filtered.length + 1 : filtered.length;
			highlight = highlight <= 0 ? count - 1 : highlight - 1;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (open && highlight >= 0) {
				if (canCreate && highlight === 0) {
					create();
				} else {
					const idx = canCreate ? highlight - 1 : highlight;
					const opt = filtered[idx];
					if (opt) select(opt);
				}
			} else if (canCreate) {
				create();
			}
		} else if (e.key === 'Escape') {
			open = false;
			highlight = -1;
			syncQuery();
		}
	}

	function onInputChange() {
		open = true;
		highlight = -1;
		if (freeform) commit(query);
	}

	function onBlur() {
		if (freeform) {
			const v = query.trim();
			if (v !== value) commit(v);
		}
		syncQuery();
	}

	$effect(() => {
		if (!open) return;
		updatePos();
		function onScroll() {
			updatePos();
		}
		window.addEventListener('scroll', onScroll, true);
		window.addEventListener('resize', onScroll);
		return () => {
			window.removeEventListener('scroll', onScroll, true);
			window.removeEventListener('resize', onScroll);
		};
	});

	$effect(() => {
		if (!open) return;
		function onPointerDown(e: PointerEvent) {
			const target = e.target as Node;
			if (rootEl && popEl && !rootEl.contains(target) && !popEl.contains(target)) {
				open = false;
				syncQuery();
			}
		}
		document.addEventListener('pointerdown', onPointerDown);
		return () => document.removeEventListener('pointerdown', onPointerDown);
	});
</script>

<div bind:this={rootEl} class="relative">
	<div bind:this={inputWrapEl}>
		<Input
			bind:value={query}
			{placeholder}
			onfocus={() => {
				open = true;
				syncQuery();
			}}
			oninput={onInputChange}
			onkeydown={onKeydown}
			onblur={onBlur}
		/>
	</div>
</div>

{#if open && (filtered.length > 0 || canCreate)}
	<div
		use:portal
		bind:this={popEl}
		data-testid="soi-popup"
		style="position:fixed;top:{pos.top}px;left:{pos.left}px;width:{pos.width}px;z-index:200;"
		class="max-h-56 overflow-auto rounded-md border border-input bg-popover p-1 text-popover-foreground shadow-md"
	>
		{#if canCreate}
			<button
				type="button"
				class:bg-accent={highlight === 0}
				class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm"
				onpointerenter={() => (highlight = 0)}
				onclick={create}
				onmousedown={(e) => e.preventDefault()}
			>
				<span class="font-medium">Create "{query.trim()}"</span>
			</button>
			{#if filtered.length > 0}<div class="my-1 border-t"></div>{/if}
		{/if}
		{#each filtered as o, i (o.value)}
			<button
				type="button"
				class:bg-accent={highlight === (canCreate ? i + 1 : i)}
				class="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm"
				onpointerenter={() => (highlight = canCreate ? i + 1 : i)}
				onclick={() => select(o)}
				onmousedown={(e) => e.preventDefault()}
			>
				<span>{o.label}</span>
				{#if o.value !== o.label}
					<span class="text-xs text-muted-foreground">{o.value}</span>
				{/if}
			</button>
		{/each}
	</div>
{/if}
