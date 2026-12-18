// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/**
 * Regras de engenharia verificáveis (docs/07-regras-de-engenharia.md):
 * - fronteiras de camada: core ← state ← features; shared não conhece estado;
 *   core/ e state/ não tocam o navegador: platform/ o adapta;
 * - funções pequenas e de baixa complexidade (o tamanho de arquivo fica com
 *   scripts/check-file-budgets.mjs, que conhece o papel de cada arquivo);
 * - componentes OnPush com o prefixo lectio.
 */

/**
 * Portas do navegador. core/ e state/ não as tocam: o que precisam do ambiente vem de
 * platform/ (adaptadores injetáveis, trocáveis em teste). Tipos como Event e Element
 * continuam livres; o que se proíbe é o acesso direto.
 */
const BROWSER_GLOBALS = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'location',
  'history',
  'matchMedia',
  'getComputedStyle',
  'requestAnimationFrame',
  'CSS',
  'scrollTo',
  'scrollBy',
  'scrollX',
  'scrollY',
  'innerWidth',
  'innerHeight',
  'addEventListener',
  'removeEventListener',
];
const browserBan = (layer) =>
  BROWSER_GLOBALS.map((name) => ({
    name,
    message: `${layer}/ não acessa o navegador: use um adaptador de platform/.`,
  }));

/** Proíbe importar camadas acima (o caminho relativo pode ter qualquer profundidade). */
const layerBan = (layers, message) => ({
  patterns: layers.map((layer) => ({ group: [`**/${layer}/**`, `**/${layer}`], message })),
});

module.exports = tseslint.config(
  { ignores: ['dist/', '.angular/', 'coverage/', 'test-results/', 'playwright-report/'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'lectio', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'lectio', style: 'camelCase' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/no-output-native': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-definitions': 'off', // type alias é usado de propósito (Keyframe)
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [],
          ...layerBan(
            ['state', 'features', 'shared', 'platform'],
            'core/ é a base: não importa camadas de cima.',
          ),
        },
      ],
      'no-restricted-globals': ['error', ...browserBan('core')],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportDeclaration[source.value=/^@angular\\u002F/]',
          message: 'core/ é TypeScript puro: sem Angular (teste e reuso sem TestBed).',
        },
      ],
    },
  },
  {
    files: ['src/app/state/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        layerBan(['features', 'shared'], 'state/ não conhece componentes.'),
      ],
      'no-restricted-globals': ['error', ...browserBan('state')],
      'no-restricted-syntax': [
        'error',
        {
          // Quem lê um store não grava nele: o signal fica privado, sai por asReadonly() e
          // muda só pelos métodos do próprio store (docs/07, regra de encapsulamento).
          selector:
            'PropertyDefinition[accessibility!="private"][value.callee.name=/^(signal|linkedSignal|model)$/]',
          message:
            'Signal gravável público em state/: declare-o private e exponha xState.asReadonly() e métodos.',
        },
      ],
    },
  },
  {
    files: ['src/app/platform/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        layerBan(
          ['state', 'features', 'shared'],
          'platform/ só adapta o navegador: não conhece estado nem componentes.',
        ),
      ],
    },
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        layerBan(['state', 'features'], 'shared/ é apresentacional: recebe dados por input().'),
      ],
    },
  },
  {
    // Testes descrevem cenários longos; o limite de função não ajuda ali.
    files: ['**/*.spec.ts', 'e2e/**/*.ts'],
    rules: {
      'max-lines-per-function': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
  {
    files: ['*.config.{js,ts}', 'eslint.config.js', 'scripts/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { globals: { require: 'readonly', module: 'writable', process: 'readonly' } },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
);
