import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import SelectOrInput from './SelectOrInput.svelte';

const options = [
	{ value: 'item', label: 'item' },
	{ value: 'mote', label: 'Mote of Smoke' },
	{ value: 'sword', label: 'Iron Sword' }
];

function input(): HTMLInputElement {
	return document.querySelector('input') as HTMLInputElement;
}

function popup(): HTMLDivElement | null {
	return document.querySelector('[data-testid="soi-popup"]');
}

function popupButtons(): HTMLButtonElement[] {
	return Array.from(popup()?.querySelectorAll('button') ?? []);
}

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return popupButtons().find((b) => b.textContent?.trim().includes(text));
}

describe('SelectOrInput', () => {
	it('opens the options list on focus', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.click(input());
		expect(popup()).not.toBeNull();
		expect(popupButtons().length).toBe(options.length);
	});

	it('selects an option by click and closes the popup', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.click(input());
		const target = buttonWithText('Iron Sword');
		expect(target).toBeTruthy();
		await userEvent.click(target as HTMLButtonElement);
		expect(input().value).toBe('Iron Sword');
		expect(popup()).toBeNull();
	});

	it('portals the popup to document.body instead of nesting it in the input wrapper', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.click(input());
		expect(popup()?.parentElement).toBe(document.body);
	});

	it('filters options as the user types', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.type(input(), 'sword');
		expect(popupButtons().length).toBe(1);
		expect(popupButtons()[0]?.textContent).toContain('Iron Sword');
	});

	it('creates a new value when the typed text matches nothing', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.type(input(), 'Mote of Flame');
		const createBtn = buttonWithText('Create "Mote of Flame"');
		expect(createBtn).toBeTruthy();
		await userEvent.click(createBtn as HTMLButtonElement);
		expect(input().value).toBe('Mote of Flame');
		expect(popup()).toBeNull();
	});

	it('commits typed text as the user types when freeform', async () => {
		const changes: string[] = [];
		await render(SelectOrInput, {
			value: '',
			options,
			freeform: true,
			onValueChange: (v: string) => changes.push(v)
		});
		await userEvent.type(input(), 'fresh_group');
		expect(changes.at(-1)).toBe('fresh_group');
	});

	it('does not commit typed text on input when not freeform', async () => {
		const changes: string[] = [];
		await render(SelectOrInput, {
			value: '',
			options,
			onValueChange: (v: string) => changes.push(v)
		});
		await userEvent.type(input(), 'fresh_group');
		expect(changes).toHaveLength(0);
	});

	it('selects the highlighted option with arrow keys and enter', async () => {
		await render(SelectOrInput, { value: '', options });
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');
		expect(input().value).toBe('item');
		expect(popup()).toBeNull();
	});

	it('reflects a value set externally after mount', async () => {
		const { rerender } = await render(SelectOrInput, { value: '', options });
		expect(input().value).toBe('');
		await rerender({ value: 'sword', options });
		expect(input().value).toBe('Iron Sword');
	});
});
