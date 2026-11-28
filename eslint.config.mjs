import { readFileSync } from 'node:fs';
	import js from '@eslint/js';
	import globals from 'globals';
	import promisePlugin from 'eslint-plugin-promise';
	import prettier from 'eslint-config-prettier';
	
	const pkg = JSON.parse(
	  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
	);
	
	export default [
	  { ignores: ['node_modules/', 'dist/'] },
	  js.configs.recommended,
	  promisePlugin.configs['flat/recommended'],
	  {
	    // only .js follows package.json; .mjs/.cjs keep their own defaults
	    files: ['**/*.js'],
	    languageOptions: {
	      sourceType: pkg.type === 'module' ? 'module' : 'commonjs',
	    },
	  },
	  {
	    languageOptions: { globals: globals.node },
	    rules: {
	      eqeqeq: 'error',
	      'no-unused-vars': 'warn',
	    },
	  },
	  prettier, // keep this last
	];