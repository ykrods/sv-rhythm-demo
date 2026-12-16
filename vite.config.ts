/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// https://vite.dev/config/
export default defineConfig({
  base: "/sv-rhythm-demo/",
  build: {
    outDir: "dist/sv-rhythm-demo",
  },
  plugins: [svelte()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
