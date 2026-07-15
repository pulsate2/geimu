import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit()],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	},
	server: {
		port: 5199,
		host: true,
		// Hugging Face Spaces / reverse-proxy public hosts
		allowedHosts: [
			'oalfkvj-pop.hf.space',
			'.hf.space',
			'localhost',
			'.localhost'
		]
	}
});
