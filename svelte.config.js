import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const dev = process.env.NODE_ENV === 'development';
const repoName = process.env.REPO_NAME || 'loom';

const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: 'index.html',
			precompress: false,
			strict: true
		}),
		paths: {
			base: dev ? '' : `/k0ch3rga/${repoName}`
		},
		prerender: {
			handleUnseenRoutes: 'ignore'
		}
	}
};

export default config;
