import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { get } from 'svelte/store';
import RelationGroupCard from './RelationGroupCard.svelte';
import { addRecord, addRelation, getRecord, initGraph, relations } from '$lib/stores/graph';
import type { RelationLink } from '$lib/stores/graph';

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll('button')).find(
		(b) => b.textContent?.trim() === text
	);
}

async function link(id: string, from: string, to: string): Promise<RelationLink> {
	return {
		rel: get(relations).find((r) => r.id === id)!,
		from: (await getRecord(from))!,
		to: (await getRecord(to))!
	};
}

describe('RelationGroupCard observations', () => {
	it('accumulates attempts across two observations', async () => {
		await initGraph();
		await addRecord('src_card', 'thing', { name: 'Forest' });
		await addRecord('out_card', 'item', { name: 'Logs' });
		await addRelation('r_card', 'produces', 'src_card', 'out_card', {
			attempts: 10,
			successes: 1
		});

		const links: RelationLink[] = [await link('r_card', 'src_card', 'out_card')];
		await render(RelationGroupCard, { title: 'produces', recordId: 'src_card', links });

		for (const expected of [11, 12]) {
			await userEvent.click(buttonWithText('Record observation') as HTMLButtonElement);
			await userEvent.click(document.querySelector('#obs-hit-r_card') as HTMLInputElement);
			await userEvent.click(buttonWithText('Record') as HTMLButtonElement);
			await vi.waitFor(() => {
				expect(get(relations).find((r) => r.id === 'r_card')!.properties.attempts).toBe(expected);
			});
		}
	});

	it('records the checked outcome and shares the attempt count across the group', async () => {
		await initGraph();
		await addRecord('src_m', 'thing', { name: 'Forest' });
		await addRecord('m_a', 'item', { name: 'Logs' });
		await addRecord('m_b', 'item', { name: 'Resin' });
		await addRelation('r_m_a', 'produces', 'src_m', 'm_a', { attempts: 7, successes: 3 });
		await addRelation('r_m_b', 'produces', 'src_m', 'm_b', {});

		const links: RelationLink[] = [
			await link('r_m_a', 'src_m', 'm_a'),
			await link('r_m_b', 'src_m', 'm_b')
		];
		await render(RelationGroupCard, { title: 'produces', recordId: 'src_m', links });

		await userEvent.click(buttonWithText('Record observation') as HTMLButtonElement);
		await userEvent.click(document.querySelector('#obs-hit-r_m_b') as HTMLInputElement);
		await userEvent.click(buttonWithText('Record') as HTMLButtonElement);

		await vi.waitFor(() => {
			expect(get(relations).find((r) => r.id === 'r_m_a')!.properties).toMatchObject({
				attempts: 8,
				successes: 3
			});
			expect(get(relations).find((r) => r.id === 'r_m_b')!.properties).toMatchObject({
				attempts: 8,
				successes: 1
			});
		});
	});
});
