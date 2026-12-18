import {defineConfig} from 'vite';

export default defineConfig({
  // relative URLs, so the build works under the GitHub Pages project path
  base: './',
  // the SDK is imported lazily; pre-bundling it up front avoids a dev-server reload on first sign-in
  optimizeDeps: {include: ['firebase/app', 'firebase/auth', 'firebase/firestore']},
  // the Firebase chunk (~190 kB gzipped) loads after the first screen
  build: {target: ['es2022', 'safari16', 'chrome111'], chunkSizeWarningLimit: 700},
});
