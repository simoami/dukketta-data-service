module.exports = {
  root: true,
  extends: ['prettier'],
  plugins: ['prettier'],
  parser: 'babel-eslint',
  parserOptions: {
    ecmaVersion: 7,
    sourceType: 'module'
  },
  env: {},
  globals: {
    shallow: true
  },
  rules: {
    'no-shadow': 'off',
    'no-nested-ternary': 'off',
    'import/prefer-default-export': 'off',
    'class-methods-use-this': 'off',
    'prettier/prettier': 2
  },
  settings: {
    'import/resolver': {
      node: {
        // As configured in webpack and jest
        moduleDirectory: ['node_modules', 'server']
      }
    }
  }
}