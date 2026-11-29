import { defineConfig } from 'vite';
import { execFileSync } from 'node:child_process';

export default defineConfig({
  base: './',
  define: {
    'import.meta.env.VITE_EVIDENCE_REVISION': JSON.stringify(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()),
  },
  build: { outDir: 'dist' },
});
