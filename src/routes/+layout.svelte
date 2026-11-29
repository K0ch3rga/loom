<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import WorkspaceSwitcher from '$lib/components/workspace/WorkspaceSwitcher.svelte';

	let { children } = $props();

	const navItems = [
		{ href: '/', label: 'Dashboard' },
		{ href: '/records', label: 'Records' },
		{ href: '/relations', label: 'Relations' },
		{ href: '/types', label: 'Types' }
	];
	const repoUrl =
		'https://github.com/' +
		(import.meta.env.VITE_REPO_OWNER || 'k0ch3rga') +
		'/' +
		(import.meta.env.VITE_REPO_NAME || 'loom');
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<div class="flex min-h-screen">
	<aside class="flex w-56 flex-col border-r bg-muted/30">
		<div class="p-6">
			<h1 class="text-lg font-bold tracking-tight">Loom</h1>
			<p class="text-xs text-muted-foreground">Game Graph Tracker</p>
		</div>
		<nav class="flex-1 px-3">
			{#each navItems as item (item.href)}
				<a
					href={resolve(item.href)}
					class="flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground {page
						.url.pathname === item.href
						? 'bg-accent text-accent-foreground'
						: 'text-muted-foreground'}"
				>
					{item.label}
				</a>
			{/each}
		</nav>
		<div class="mt-4 border-t px-3 pt-4">
			<WorkspaceSwitcher />
		</div>
		<div class="mt-auto px-3 pt-2 pb-3">
			<a
				href={repoUrl.includes('//') && repoUrl.split('/').length >= 5
					? repoUrl
					: 'https://github.com/' +
						(import.meta.env.VITE_REPO_OWNER || 'k0ch3rga') +
						'/' +
						(import.meta.env.VITE_REPO_NAME || 'loom')}
				target="_blank"
				rel="noopener noreferrer"
				class="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
				aria-label="GitHub"
			>
				<svg class="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
					><path
						d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
					/></svg
				>
				<span>GitHub</span>
			</a>
		</div>
	</aside>

	<main class="flex-1 overflow-auto">
		<div class="p-8">
			{@render children()}
		</div>
	</main>
</div>
