import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import RecordFilters from './RecordFilters.svelte';

const suggestions = ['type:item', 'type:note', 'fire:*', 'aspect:*', 'aspect:5', 'name'];

function input(): HTMLInputElement {
	return document.querySelector('input') as HTMLInputElement;
}

function options(): HTMLButtonElement[] {
	return Array.from(
		document.querySelector('[data-testid="filter-suggestions"]')?.querySelectorAll('button') ?? []
	);
}

describe('RecordFilters', () => {
	it('shows suggestions on focus', async () => {
		await render(RecordFilters, { filterQuery: '', suggestions });
		await userEvent.click(input());
		expect(options().length).toBeGreaterThan(0);
	});

	it('filters suggestions by the current token', async () => {
		await render(RecordFilters, { filterQuery: '', suggestions });
		await userEvent.click(input());
		await userEvent.type(input(), 'asp');
		const labels = options().map((b) => b.textContent?.trim());
		expect(labels).toContain('aspect:*');
		expect(labels).not.toContain('fire:*');
	});

	it('applies a suggestion into the query', async () => {
		await render(RecordFilters, { filterQuery: '', suggestions });
		await userEvent.click(input());
		await userEvent.type(input(), 'fire');
		const target = options().find((b) => b.textContent?.includes('fire:*'));
		expect(target).toBeTruthy();
		await userEvent.click(target as HTMLButtonElement);
		expect(input().value).toBe('fire:* ');
	});
});
