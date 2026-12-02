import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { defineConfig } from '@lynx-js/rspeedy';

export default defineConfig({
  source: { entry: { asistente: './src/index.tsx' } },
  plugins: [pluginReactLynx()],
  environments: { web: {}, lynx: {} },
  output: { assetPrefix: './' },
});
