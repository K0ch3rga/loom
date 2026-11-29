import type { PropertySchema } from '$lib/core/types';
import { addRecord, addRelation, createObjectType } from '$lib/stores/graph';

const entitySchema: PropertySchema = {
	name: { label: 'Name', type: 'string', isType: true },
	description: { label: 'Description', type: 'string' }
};

const itemSchema: PropertySchema = {
	damage: { label: 'Damage', type: 'number', default: 0 },
	armor: { label: 'Armor', type: 'number', default: 0 }
};

const stationSchema: PropertySchema = {};

const riteSchema: PropertySchema = {
	knock: { label: 'Knock', type: 'number', default: 0 },
	winter: { label: 'Winter', type: 'number', default: 0 },
	forge: { label: 'Forge', type: 'number', default: 0 },
	lantern: { label: 'Lantern', type: 'number', default: 0 },
	grail: { label: 'Grail', type: 'number', default: 0 },
	moth: { label: 'Moth', type: 'number', default: 0 },
	heart: { label: 'Heart', type: 'number', default: 0 },
	edge: { label: 'Edge', type: 'number', default: 0 },
	secret_histories: { label: 'Secret Histories', type: 'number', default: 0 }
};

const summonsSchema: PropertySchema = {};

export async function seedDemo() {
	await createObjectType('entity', entitySchema);
	await createObjectType('item', itemSchema, 'entity');
	await createObjectType('station', stationSchema, 'entity');
	await createObjectType('rite', riteSchema, 'entity');
	await createObjectType('summon', summonsSchema, 'entity');

	await addRecord('iron_ore', 'item', { name: 'Iron Ore', ore: true, metal: true });
	await addRecord('coal', 'item', { name: 'Coal', ore: true, fuel: true });
	await addRecord('iron_bar', 'item', { name: 'Iron Bar', bar: true, metal: true });
	await addRecord('iron_sword', 'item', {
		name: 'Iron Sword',
		damage: 12,
		weapon: true,
		metal: true
	});
	await addRecord('iron_shield', 'item', { name: 'Iron Shield', armor: 8, metal: true });
	await addRecord('wood', 'item', { name: 'Wood', material: true, fuel: true });
	await addRecord('leather', 'item', { name: 'Leather', material: true });
	await addRecord('leather_armor', 'item', { name: 'Leather Armor', armor: 5 });
	await addRecord('planks', 'item', { name: 'Planks', material: true });

	await addRecord('forge', 'station', { name: 'Forge', description: 'Smelts ore into bars' });
	await addRecord('anvil', 'station', { name: 'Anvil', description: 'Shapes metal into gear' });
	await addRecord('workbench', 'station', { name: 'Workbench', description: 'General crafting' });

	// Smelt iron bar: iron_ore x2 + coal x1 at forge (5 attempts, 3 successes)
	await addRelation(
		'rel_io_bar',
		'input',
		'iron_ore',
		'iron_bar',
		{ qty: 2, attempts: 5, successes: 3 },
		'smelt_iron_bar'
	);
	await addRelation('rel_coal_bar', 'input', 'coal', 'iron_bar', { qty: 1 }, 'smelt_iron_bar');
	await addRelation('rel_forge_bar', 'at', 'forge', 'iron_bar', {}, 'smelt_iron_bar');

	// Forge iron sword: iron_bar x2 + coal x1 at anvil (3 attempts, 2 successes)
	await addRelation(
		'rel_bar_sword',
		'input',
		'iron_bar',
		'iron_sword',
		{ qty: 2, attempts: 3, successes: 2 },
		'forge_iron_sword'
	);
	await addRelation(
		'rel_coal_sword',
		'input',
		'coal',
		'iron_sword',
		{ qty: 1 },
		'forge_iron_sword'
	);
	await addRelation('rel_anvil_sword', 'at', 'anvil', 'iron_sword', {}, 'forge_iron_sword');

	// Forge iron shield: iron_bar x3 at anvil (2 attempts, 2 successes)
	await addRelation(
		'rel_bar_shield',
		'input',
		'iron_bar',
		'iron_shield',
		{ qty: 3, attempts: 2, successes: 2 },
		'forge_iron_shield'
	);
	await addRelation('rel_anvil_shield', 'at', 'anvil', 'iron_shield', {}, 'forge_iron_shield');

	// Craft leather armor: leather x2 at workbench (4 attempts, 4 successes)
	await addRelation(
		'rel_leather_armor_in',
		'input',
		'leather',
		'leather_armor',
		{ qty: 2, attempts: 4, successes: 4 },
		'craft_leather_armor'
	);
	await addRelation(
		'rel_workbench_armor',
		'at',
		'workbench',
		'leather_armor',
		{},
		'craft_leather_armor'
	);

	// Cut planks: wood x1 at workbench -> planks x4 (6 attempts, 6 successes)
	await addRelation(
		'rel_wood_planks',
		'input',
		'wood',
		'planks',
		{ qty: 1, attempts: 6, successes: 6 },
		'cut_planks'
	);
	await addRelation('rel_workbench_planks', 'at', 'workbench', 'planks', {}, 'cut_planks');

	// ---- Rituals ----
	// Summon a creature of smoky deception: Knock 2 + Winter 2 + Forge 6
	await addRecord('summon_caligine', 'rite', {
		name: 'Summon a Creature of Smoky Deception',
		knock: 2,
		winter: 2,
		forge: 6,
		ritual: true,
		summoning: true
	});
	await addRecord('mote_of_smoke', 'item', { name: 'Mote of Smoke', forge: 2, influence: true });
	await addRecord('flake_of_winter', 'item', {
		name: 'Flake of Winter',
		winter: 2,
		influence: true
	});
	await addRecord('door_that_opens', 'item', {
		name: 'The Door That Opens',
		knock: 2,
		influence: true
	});
	await addRecord('caligine', 'summon', { name: 'Caligine', spirit: true, forge: true });

	await addRelation(
		'rel_caligine_knock',
		'input',
		'door_that_opens',
		'summon_caligine',
		{ qty: 1 },
		'caligine_summon'
	);
	await addRelation(
		'rel_caligine_winter',
		'input',
		'flake_of_winter',
		'summon_caligine',
		{ qty: 1 },
		'caligine_summon'
	);
	await addRelation(
		'rel_caligine_forge',
		'input',
		'mote_of_smoke',
		'summon_caligine',
		{ qty: 1 },
		'caligine_summon'
	);
	await addRelation(
		'rel_caligine_out',
		'output',
		'summon_caligine',
		'caligine',
		{ attempts: 7, successes: 5 },
		'caligine_summon'
	);
}
