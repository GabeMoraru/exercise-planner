import js from '@eslint/js';
import globals from 'globals';

export default [
  {ignores: ['dist/', 'node_modules/', 'test-results/', 'public/']},
  js.configs.recommended,
  // empty catches are deliberate: storage or a browser feature being unavailable is not an error
  {
    rules: {
      'no-empty': ['error', {allowEmptyCatch: true}],
      'no-unused-vars': ['error', {caughtErrors: 'none', ignoreRestSiblings: true}],
    },
  },
  {files: ['src/**/*.js'], languageOptions: {globals: globals.browser}},
  // tests run in Node; the callbacks they pass to page.evaluate run in the browser
  {
    files: ['test/**/*.js', '*.config.js'],
    languageOptions: {globals: {...globals.node, ...globals.browser, T: 'readonly'}},
  },
];
