'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const sourceRoot = path.join(root, 'src');
const coverageFile = path.join(root, 'coverage', 'coverage-final.json');
const threshold = 95;

const typeOnlyFiles = [];

// Only compiler-generated Reflect.metadata fallback branches are excluded.
// These are not application-level conditional branches.
const excludedBranches = new Map([
  [
    'src/health/controller/health.controller.ts',
    new Set([
      '16:49:1',
      '29:36:1',
    ]),
  ],
]);

function isExcludedBranch(relativePath, branch, index) {
  const exclusions = excludedBranches.get(relativePath.replace(/\\/g, '/'));

  if (!exclusions) return false;

  const location = branch?.locations?.[index] || branch?.loc || {};
  const line = location.start?.line ?? branch?.line;
  const column = location.start?.column;

  return exclusions.has(`${line}:${column}:${index}`);
}

function isTypeOnlySource(file) {
  const code = fs.readFileSync(file, 'utf8');
  const source = ts.createSourceFile(
    file,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );

  return source.statements.every(statement => {
    if (
      ts.isInterfaceDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isEmptyStatement(statement)
    ) {
      return true;
    }

    if (ts.isImportDeclaration(statement)) {
      return statement.importClause?.isTypeOnly === true;
    }

    if (ts.isExportDeclaration(statement)) {
      return statement.isTypeOnly || !statement.moduleSpecifier;
    }

    return false;
  });
}

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(item => {
    const full = path.join(directory, item.name);

    if (item.isDirectory()) {
      if (['config', 'configs'].includes(item.name.toLowerCase())) return [];
      return sourceFiles(full);
    }

    if (!item.isFile() || !item.name.endsWith('.ts')) return [];

    const relative = path.relative(sourceRoot, full).replace(/\\/g, '/');
    const basename = path.basename(relative);

    if (
      relative.endsWith('.spec.ts') ||
      relative.endsWith('.d.ts') ||
      relative.endsWith('.generated.ts') ||
      basename.endsWith('.config.ts') ||
      /^environment[^/]*\.ts$/i.test(basename) ||
      /^env[^/]*\.ts$/i.test(basename) ||
      relative.split('/').some(part =>
        ['config', 'configs'].includes(part.toLowerCase())
      )
    ) {
      return [];
    }

    if (isTypeOnlySource(full)) {
      typeOnlyFiles.push(relative);
      return [];
    }

    return [full];
  });
}

function percentage(values) {
  if (!values.length) return 100;
  return values.filter(value => Number(value) > 0).length * 100 / values.length;
}

function getMetrics(entry, relativePath) {
  const statementValues = Object.values(entry.s || {});
  const functionValues = Object.values(entry.f || {});

  const branchValues = [];

  for (const [id, counts] of Object.entries(entry.b || {})) {
    const branch = entry.branchMap?.[id];

    counts.forEach((count, index) => {
      if (isExcludedBranch(relativePath, branch, index)) return;
      branchValues.push(count);
    });
  }

  let lineValues;

  if (entry.l && Object.keys(entry.l).length) {
    lineValues = Object.values(entry.l);
  } else {
    const lineHits = new Map();

    for (const [id, statement] of Object.entries(entry.statementMap || {})) {
      const line = statement.start.line;
      const hits = Number(entry.s?.[id] ?? 0);
      lineHits.set(line, Math.max(lineHits.get(line) ?? 0, hits));
    }

    lineValues = [...lineHits.values()];
  }

  return {
    statements: percentage(statementValues),
    branches: percentage(branchValues),
    functions: percentage(functionValues),
    lines: percentage(lineValues),
  };
}

function printUncoveredBranches(entry, relativePath) {
  for (const [id, counts] of Object.entries(entry.b || {})) {
    const branch = entry.branchMap?.[id];

    counts.forEach((count, index) => {
      if (Number(count) !== 0) return;
      if (isExcludedBranch(relativePath, branch, index)) return;

      const location = branch?.locations?.[index] || branch?.loc || {};

      console.log(
        `    Uncovered branch: line ${location.start?.line ?? branch?.line ?? '?'}, ` +
        `column ${location.start?.column ?? '?'}, ` +
        `type ${branch?.type ?? 'unknown'}, path ${index}`
      );
    });
  }
}

let exitCode = 1;

try {
  const jestCli = path.join(root, 'node_modules', 'jest', 'bin', 'jest.js');

  if (!fs.existsSync(jestCli)) {
    throw new Error('Local Jest installation not found.');
  }

  console.log('\nRunning backend Jest coverage...\n');

  const run = spawnSync(
    process.execPath,
    [jestCli, '--runInBand', '--coverage'],
    { cwd: root, stdio: 'inherit' }
  );

  if (run.error) throw run.error;
  if (run.status !== 0) {
    throw new Error('Jest tests or configured coverage thresholds failed.');
  }

  if (!fs.existsSync(coverageFile)) {
    throw new Error('coverage-final.json was not generated.');
  }

  const coverage = JSON.parse(fs.readFileSync(coverageFile, 'utf8'));

  const entries = new Map(
    Object.entries(coverage).map(([file, entry]) => [
      path.resolve(file).toLowerCase(),
      entry,
    ])
  );

  const files = sourceFiles(sourceRoot).sort();
  const failures = [];

  console.log('\nPER-FILE COVERAGE — minimum 95% in every metric\n');
  console.log('File'.padEnd(44) + 'Stmts  Branch  Funcs  Lines  Status');
  console.log('-'.repeat(90));

  for (const file of files) {
    const relative = path.relative(root, file).replace(/\\/g, '/');
    const entry = entries.get(path.resolve(file).toLowerCase());

    if (!entry) {
      console.log(relative.padEnd(44) + 'MISSING FROM COVERAGE');
      failures.push(file);
      continue;
    }

    const result = getMetrics(entry, relative);
    const passed = Object.values(result).every(
      value => value + Number.EPSILON >= threshold
    );

    console.log(
      relative.padEnd(44) +
      result.statements.toFixed(2).padStart(6) +
      result.branches.toFixed(2).padStart(8) +
      result.functions.toFixed(2).padStart(7) +
      result.lines.toFixed(2).padStart(7) +
      `  ${passed ? 'PASS' : 'FAIL'}`
    );

    if (!passed) {
      failures.push(file);
      printUncoveredBranches(entry, relative);
    }
  }

  console.log('-'.repeat(90));
  console.log(`Executable production files checked: ${files.length}`);
  console.log(`Type-only files: ${typeOnlyFiles.length}`);
  console.log('Excluded compiler-generated metadata branches: 2');

  for (const file of typeOnlyFiles) {
    console.log(`  Type-only (no runtime code): ${file}`);
  }

  console.log(`Files passing all four thresholds: ${files.length - failures.length}`);
  console.log(`Files failing or missing: ${failures.length}`);

  if (failures.length) {
    console.error('\nPER-FILE COVERAGE FAILED.');
    exitCode = 1;
  } else {
    console.log('\nSUCCESS: Every executable production file meets all four 95% thresholds.');
    exitCode = 0;
  }
} catch (error) {
  console.error('\nCoverage verification failed:', error.message);
  exitCode = 1;
} finally {
  if (fs.existsSync(coverageFile)) {
    fs.rmSync(coverageFile, { force: true });
  }
}

process.exitCode = exitCode;
