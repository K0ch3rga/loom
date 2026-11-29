# TODO

## Attributes: tags merged into properties

A **tag** is just a boolean attribute (an HTML-style flag): present = `true`, absent = gone. The
separate `GraphRecord.tags` array is gone. A **flag** is any property whose value is `true`.

- Storage: flags live in `properties` (`fire: true`). `DBService` is at v2 and migrates old
  `record.tags` arrays into `properties[tag] = true` on upgrade.
- UI: `RecordProps.svelte` shows a single **Attributes** section — flag attributes as badges
  (add/remove) plus the typed `PropertyEditor` for valued attributes (flag keys hidden via
  `hiddenKeys`). `RecordCard` renders flags as clickable badges and omits them from the
  `key: value` list.
- Filtering: there is no `tag:` token anymore. A flag is queried with `key:*` (present) or
  `key:true`.
- Caveat: a flag key collides with a same-named value property (e.g. tag `armor` vs `armor: 8`).
  The value property wins; the seed drops the colliding category flags.
- Property `type` (`string|number|boolean`) is only a _hint_ for the input widget
  (`PropertyEditor.typeFor`); values otherwise carry their own JS type.

## Type inheritance

Types form a **single-parent** tree (`ObjectType.parent?: string`). Records inherit their type's
properties through the chain; a child can override any inherited key.

- Resolution lives in `src/lib/core/typeSchema.ts` (`resolveTypeSchema`). It walks root → child and
  merges per key, so an override keeps inherited fields it does not redeclare (`label`, `isType`, …).
- `getTypeDef` in the store returns the **resolved** schema, so record name, property editors and
  filters see inherited properties. `getOwnTypeDef` returns only what is declared on the type and
  is used when editing (e.g. `RecordProps` toggling `isType` writes an override, not duplicates).
- Cycles are guarded in resolution and `canInheritFrom` / `descendantIds` keep the parent picker
  from offering self or descendants. Deleting a type clears the `parent` of its direct children.
- UI: `TypeSchemaEditor` has a parent picker plus a read-only **Inherited** list (overrides marked);
  `TypeCard` and `CreateTypeDialog` show/label inherited properties. Seed demos this with an
  `entity` base that `item`, `station`, `rite` and `summon` inherit.

## Relation groups (high-order)

Relation groups are stored as a `group` string on relations and are now **first-class views** (no new
domain entity):

- Store helpers: `getRelationGroup(groupKey)`, `getAllRelationGroups()` return every relation carrying
  that group across the whole graph (`src/lib/stores/graph.ts`). `getRelationGroups(recordId)` still
  shows groups incident to a record for the detail page.
- Pages: `/groups/[key]` lists all members, records involved, relation rows (with attempts/chance and
  qty where present), and quick links. Groups appear in `RelationGroupCard` headers (clickable) and
  in the Relations page + the flat `RelationTable` group links.
- A relation with no `group` is still a **group of one** on record detail pages (unchanged).

## Observation abstraction (not a domain entity)

"Observation" is how the app is meant to be used (a human records observed values on relations),
not a stored type. Do **not** add an observation entity. Observed values live on relations:

- Outcome variability lives on the **output** relation.
- Chance is **observed only**: `attempts` + `successes` (derived %). No declared `chance`.
- Quantity is `qty` + `spread` (observed; the actor does not know an initial range).

### Recording observations (implemented)

- The record detail page shows **only the group view** (`RelationTabs.svelte` renders
  `getRelationGroups(recordId)`). A relation with no `group` is a **group of one**, so it still
  gets its own card (titled by its relation type).
- UI: a **"Record observation"** button on the `RelationGroupCard` header (shown when the card
  has outgoing/`produces` links). Opens `RecordObservationDialog.svelte`: check which outcomes
  yielded and enter the qty for each.
- An **attempt** belongs to the **group**, not the individual relation. On submit
  (`recordGroupObservation` in `src/lib/helpers.ts`):
  - `base = max(attempts)` across the group's member relations; every member that is an outcome
    (or already carries an `attempts` count, e.g. an input edge) is set to `base + 1`, so all
    outcomes share one denominator and a newly added outcome inherits the current count.
  - `successes += 1` only on the checked outcomes.
  - Running quantity stats kept in hidden accumulator props `qty_sum` / `qty_sumsq` / `qty_count`;
    derived `qty` (mean) and `spread` (std dev) are written back. `relationStatParts` hides all
    these keys from the generic tail.
- UI display: the attempt count and per-outcome success rate are shown **once in the group card
  header**, labelled by the produced record, so they are not repeated ambiguously on input/related
  rows. Rows use `relationValueParts` (qty + other props only); the flat `RelationTable` still uses
  `relationStatParts` (rate included).
