import { defineConfig } from 'vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  define: { __DV_MOCK__: JSON.stringify(process.env.DV_MOCK === '1') },
  plugins: [devvit()],
});
