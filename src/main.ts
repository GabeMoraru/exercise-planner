import './styles/app.css';
import {mount} from 'svelte';
import App from './App.svelte';
import {takeLinkedCode} from './app/friends.svelte.ts';
import {startSync} from './app/sync.svelte.ts';
import {installPressFeedback} from './ui/motion.ts';

// dev server only: ?fresh forgets everything this address saved (data, sign-in, Firestore cache), for a first run
if (import.meta.env.DEV && new URLSearchParams(location.search).has('fresh')) {
  localStorage.clear();
  await Promise.all((await indexedDB.databases()).map(({name}) => name && indexedDB.deleteDatabase(name)));
  history.replaceState(null, '', location.pathname);
}

installPressFeedback();
takeLinkedCode();
mount(App, {target: document.body});
startSync();

// dev server and test build (`--mode test`) only: window.T reads any module's live exports, e.g. T.store, T.plan(4)
if (import.meta.env.DEV || import.meta.env.MODE === 'test')
  Promise.all(
    Object.values(import.meta.glob(['./**/*.ts', '!./main.ts', '!./services/firebase.ts'])).map((load) => load()),
  ).then((modules) => {
    (window as unknown as {T: unknown}).T = new Proxy(
      {},
      {get: (_, name) => (modules as Record<string | symbol, unknown>[]).find((m) => name in m)?.[name]},
    );
  });
