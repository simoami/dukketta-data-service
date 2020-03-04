module.exports = {
  settings: {
    'import/resolver': {
      'typescript': {}
    },
    'import/ignore': ['node_modules']
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    // project: './tsconfig.eslint.json',
    tsconfigRootDir: __dirname
  },
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:import/errors',
    'plugin:import/warnings',
    'plugin:import/typescript'
  ],
  env: {
    'es6': true,
    'node': true
  },
  rules: {
    'prettier/prettier': [
      'error',
      {
        singleQuote: true,
        trailingComma: 'all',
        printWidth: 140
      },
    ],
    'import/order': ['error', {
      'groups': [
        ['external', 'builtin'],
        'internal',
        ['parent', 'sibling', 'index'],
      ],
    }],
    'semi': 'off',
    '@typescript-eslint/semi': ['error', 'never'],
    '@typescript-eslint/camelcase': 'off',
    '@typescript-eslint/no-use-before-define': ['error', 'nofunc'],
    '@typescript-eslint/no-unused-vars': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/member-delimiter-style': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/interface-name-prefix': 'off',
    'import/no-cycle': 0
  },
  plugins: [
    "prettier",
    "import"
  ]
}
