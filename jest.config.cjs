/** @type {import('jest').Config} */
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  moduleFileExtensions: ['js', 'json', 'ts'],
  testRegex: '.*\\.spec\\.ts$',

  transform: {
    '^.+\\.(t|j)s$': [
      'ts-jest',
      { tsconfig: 'tsconfig.spec.json' }
    ]
  },

  collectCoverage: false,

  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/*.config.ts',
    '!src/**/config/**',
    '!src/**/environment*.ts',
    '!src/**/env*.ts'
  ],

  coverageDirectory: './coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html', 'json'],

  coverageThreshold: {
    global: {
      statements: 95,
      branches: 95,
      functions: 95,
      lines: 95
    }
  },

  clearMocks: true,
  restoreMocks: true
};
