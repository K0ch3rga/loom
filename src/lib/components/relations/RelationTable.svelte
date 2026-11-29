<script lang="ts">
	import type { Relation } from '$lib/core/types';
	import { relationStatParts } from '$lib/helpers';
	import * as Card from '$lib/components/ui/card';
	import { Badge } from '$lib/components/ui/badge';
	import * as Table from '$lib/components/ui/table';
	import { resolve } from '$app/paths';

	let { relations }: { relations: Relation[] } = $props();
</script>

<Card.Root>
	<Card.Content class="p-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Type</Table.Head>
					<Table.Head>From</Table.Head>
					<Table.Head>To</Table.Head>
					<Table.Head>Properties</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each relations as rel (rel.id)}
					<Table.Row>
						<Table.Cell>
							<Badge variant="outline">{rel.type}</Badge>
						</Table.Cell>
						<Table.Cell>
							<a href={resolve(`/records/${rel.fromId}`)} class="text-primary hover:underline">
								{rel.fromId}
							</a>
						</Table.Cell>
						<Table.Cell>
							<a href={resolve(`/records/${rel.toId}`)} class="text-primary hover:underline">
								{rel.toId}
							</a>
						</Table.Cell>
						<Table.Cell>
							{#if Object.keys(rel.properties).length > 0}
								<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
									{#each relationStatParts(rel) as part (part)}
										<span>{part}</span>
									{/each}
								</div>
							{:else}
								<span class="text-xs text-muted-foreground">—</span>
							{/if}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={4} class="h-24 text-center text-muted-foreground">
							No relations found
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Content>
</Card.Root>
