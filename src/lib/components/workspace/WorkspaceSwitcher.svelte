<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { activeWorkspaceId, switchWorkspace } from '$lib/stores/graph';
	import {
		getWorkspaces,
		createWorkspace,
		renameWorkspace,
		deleteWorkspace,
		getActiveWorkspaceId
	} from '$lib/core/workspaces';
	import type { Workspace } from '$lib/core/workspaces';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Dialog from '$lib/components/ui/dialog';

	let workspaces = $state<Workspace[]>(getWorkspaces());
	let dialogOpen = $state(false);
	let newName = $state('');
	let renameId = $state<string | null>(null);
	let renameName = $state('');

	onMount(() => {
		workspaces = getWorkspaces();
		if ($activeWorkspaceId !== getActiveWorkspaceId()) {
			activeWorkspaceId.set(getActiveWorkspaceId());
		}
	});

	async function handleSwitch(id: string) {
		if (id === $activeWorkspaceId) return;
		await switchWorkspace(id);
		workspaces = getWorkspaces();
		goto(resolve('/'));
	}

	function openCreate() {
		newName = '';
		dialogOpen = true;
	}

	async function handleCreate() {
		if (!newName.trim()) return;
		const ws = createWorkspace(newName);
		workspaces = getWorkspaces();
		dialogOpen = false;
		await switchWorkspace(ws.id);
		goto(resolve('/'));
	}

	function startRename(ws: Workspace) {
		renameId = ws.id;
		renameName = ws.name;
	}

	async function handleRename() {
		if (!renameId) return;
		workspaces = renameWorkspace(renameId, renameName);
		renameId = null;
		renameName = '';
	}

	async function handleDelete(id: string) {
		if (id === 'default') return;
		workspaces = deleteWorkspace(id);
		if (id === $activeWorkspaceId) {
			const current = getWorkspaces();
			await switchWorkspace(current[0]?.id ?? 'default');
			goto(resolve('/'));
		}
	}
</script>

<div class="space-y-2">
	<div class="flex items-center justify-between">
		<span class="text-sm font-medium">Workspace</span>
		<Button size="sm" variant="ghost" onclick={openCreate}>+ New</Button>
	</div>
	<div class="space-y-1">
		{#each workspaces as ws (ws.id)}
			<div
				class="flex items-center justify-between rounded-md px-2 py-1 {ws.id === $activeWorkspaceId
					? 'bg-muted'
					: 'hover:bg-muted/50'}"
			>
				<button class="flex-1 text-left text-sm" onclick={() => handleSwitch(ws.id)}>
					{ws.name}
				</button>
				<div class="flex gap-1">
					<button
						class="text-xs text-muted-foreground hover:text-foreground"
						onclick={() => startRename(ws)}
					>
						rename
					</button>
					{#if ws.id !== 'default'}
						<button
							class="text-xs text-muted-foreground hover:text-destructive"
							onclick={() => handleDelete(ws.id)}
						>
							delete
						</button>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>

{#if renameId}
	<div class="mt-2 flex items-center gap-2">
		<Input class="h-7 text-xs" bind:value={renameName} />
		<Button size="sm" variant="outline" onclick={handleRename}>Save</Button>
		<Button size="sm" variant="ghost" onclick={() => (renameId = null)}>Cancel</Button>
	</div>
{/if}

<Dialog.Root bind:open={dialogOpen}>
	{#if dialogOpen}
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Create Workspace</Dialog.Title>
				<Dialog.Description>Create a separate database for this workspace</Dialog.Description>
			</Dialog.Header>
			<form
				class="space-y-4"
				onsubmit={(e) => {
					e.preventDefault();
					handleCreate();
				}}
			>
				<div class="space-y-2">
					<Label for="ws-name">Name</Label>
					<Input id="ws-name" bind:value={newName} placeholder="e.g. Campaign 2" />
				</div>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (dialogOpen = false)}
						>Cancel</Button
					>
					<Button type="submit">Create</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	{/if}
</Dialog.Root>
