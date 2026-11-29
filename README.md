# Loom

**Loom is an experiment — a fully vibecoded app. No human touched the code.**

## What is Loom?

Loom is a local-first game-graph tracker built with SvelteKit. It was created entirely by vibecoding as an exploratory experiment in AI-assisted development, not as a polished product or framework.

- **Records & types** — Create typed nodes with inheritable schemas. Types support single-parent inheritance, resolved properties, and per-record attributes/flags.
- **Relations & groups** — Link records with typed relations, group them into high-order relation groups, and browse whole groups across the graph.
- **Observations** — Record observed attempts/successes and quantities on relation groups. Stats roll up at the group level with per-outcome breakdowns.
- **Attributes/flags** — Properties are unified; flags are boolean attributes (`key: true`), filterable as `key:*` or `key:true`.
- **Multi-workspace** — Create and switch between separate local IndexedDB workspaces entirely in the browser.
- **Local-first** — Data lives in IndexedDB; no backend required. CI can deploy a static build to GitHub Pages.

## Tech Stack

- [Svelte 5](https://svelte.dev/) + [SvelteKit 2](https://svelte.dev/docs/kit)
- [TypeScript 6](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [shadcn-svelte](https://www.shadcn-svelte.com/) style UI components
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) via custom services
- [Vitest](https://vitest.dev/) (server + browser/component tests)

## Development

```sh
pnpm install
pnpm dev
```

## Build

```sh
pnpm build
pnpm preview
```

## Testing & Checks

```sh
pnpm test        # run unit tests
pnpm check       # svelte-check
pnpm lint        # prettier + eslint
```

## Deployment

A GitHub Actions workflow deploys the static build to GitHub Pages. The repo name/owner are injected via environment variables so the app works under a subpath.
