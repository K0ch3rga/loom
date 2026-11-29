import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { get } from 'svelte/store';
import RecordObservationDialog from './RecordObservationDialog.svelte';
import { addRecord, addRelation, getRecord, initGraph, relations } from '$lib/stores/graph';

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll('button')).find((b) =>
		b.textContent?.trim().includes(text)
	);
}

describe('RecordObservationDialog', () => {
	it('accumulates attempts across observations', async () => {
		await initGraph();
		await addRecord('src_obs', 'thing', { name: 'Forest' });
		await addRecord('out_obs', 'item', { name: 'Logs' });
		await addRelation('r_obs', 'produces', 'src_obs', 'out_obs', {
			attempts: 10,
			successes: 1
		});

		const rel = get(relations).find((r) => r.id === 'r_obs')!;
		const from = (await getRecord('src_obs'))!;
		const to = (await getRecord('out_obs'))!;

		await render(RecordObservationDialog, {
			open: true,
			outcomes: [{ rel, from, to }],
			groupRelations: [rel]
		});

		const checkbox = document.querySelector('input[type="checkbox"]') as HTMLInputElement;
		await userEvent.click(checkbox);
		await userEvent.click(buttonWithText('Record') as HTMLButtonElement);

		await vi.waitFor(() => {
			const updated = get(relations).find((r) => r.id === 'r_obs')!;
			expect(updated.properties.attempts).toBe(11);
			expect(updated.properties.successes).toBe(2);
		});
	});

	it('gives a newly added outcome the shared group attempt count', async () => {
		await initGraph();
		await addRecord('src_g', 'thing', { name: 'Forest' });
		await addRecord('g_old', 'item', { name: 'Logs' });
		await addRecord('g_new', 'item', { name: 'Resin' });
		await addRelation('r_g_old', 'produces', 'src_g', 'g_old', { attempts: 7, successes: 3 });
		await addRelation('r_g_new', 'produces', 'src_g', 'g_new', {});

		const old = get(relations).find((r) => r.id === 'r_g_old')!;
		const nw = get(relations).find((r) => r.id === 'r_g_new')!;

		await render(RecordObservationDialog, {
			open: true,
			outcomes: [
				{ rel: old, from: (await getRecord('src_g'))!, to: (await getRecord('g_old'))! },
				{ rel: nw, from: (await getRecord('src_g'))!, to: (await getRecord('g_new'))! }
			],
			groupRelations: [old, nw]
		});

		await userEvent.click(document.querySelector('#obs-hit-r_g_new') as HTMLInputElement);
		await userEvent.click(buttonWithText('Record') as HTMLButtonElement);

		await vi.waitFor(() => {
			expect(get(relations).find((r) => r.id === 'r_g_old')!.properties).toMatchObject({
				attempts: 8,
				successes: 3
			});
			expect(get(relations).find((r) => r.id === 'r_g_new')!.properties).toMatchObject({
				attempts: 8,
				successes: 1
			});
		});
	});
});
