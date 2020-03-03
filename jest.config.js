const { pathsToModuleNameMapper } = require('ts-jest/utils')
const { compilerOptions } = require('./tsconfig')

module.exports = {
  preset: 'ts-jest',
  moduleDirectories: ['.', 'server', 'node_modules'],
  modulePathIgnorePatterns: ['<rootDir>/build'],
  moduleNameMapper: pathsToModuleNameMapper(compilerOptions.paths),
}
