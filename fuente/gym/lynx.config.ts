import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { defineConfig } from '@lynx-js/rspeedy';

export default defineConfig({
  source: { entry: { gym: './src/index.tsx' } },
  plugins: [pluginReactLynx()],
  environments: { web: {}, lynx: {} },
  output: { assetPrefix: './' },
});
