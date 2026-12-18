// Opens the app from the Vite dev server (one per test process) once its modules expose window.T (see src/main.js).
// Served on 127.0.0.1, not localhost, so the app stays on the device unless a test supplies window.firebaseStandIn.
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
let server;
async function appUrl() {
  if (!server) {
    server = await createServer({
      root: fileURLToPath(new URL('../..', import.meta.url)),
      logLevel: 'error',
      server: {host: '127.0.0.1', port: 0, hmr: false, watch: null},
    });
    await server.listen();
    // never keep a finished test process alive
    server.httpServer.unref();
  }
  return server.resolvedUrls.local[0];
}
export default async (p, wait = 300) => {
  await p.goto(await appUrl());
  await p.waitForFunction(() => window.T);
  await p.waitForTimeout(wait);
};
export {appUrl};
