module.exports = {
  env: { node: true, es2022: true, jest: true },
  extends: ['eslint:recommended'],
  parserOptions: { ecmaVersion: 2022 },
  rules: {
    'no-console': 'off',
    'no-empty': ['error', { allowEmptyCatch: true }]
  },
  overrides: [
    {
      files: ['src/offline/snapshot.js'],
      env: { browser: true, node: true }
    }
  ],
  ignorePatterns: ['snapshots/**', 'node_modules/**']
};
