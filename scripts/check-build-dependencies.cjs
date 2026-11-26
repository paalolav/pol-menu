// Compatibility contract for narrowly scoped build-tool security overrides.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

for (const consumer of ['@microsoft/api-extractor', '@typescript-eslint/typescript-estree']) {
  const fromConsumer = createRequire(require.resolve(consumer));
  test(`${consumer}: named minimatch API preserves package/file matching`, () => {
    const { minimatch } = fromConsumer('minimatch');
    assert.equal(minimatch('@scope/package', '@scope/*'), true);
    assert.equal(minimatch('other/package', '@scope/*'), false);
    assert.equal(minimatch('src/.hidden.ts', 'src/*.ts', { dot: true }), true);
    assert.equal(minimatch('src/nested/test.ts', 'src/*.ts', { dot: true }), false);
    assert.equal(minimatch('src/nested/test.ts', 'src/**/*.ts', { dot: true }), true);
  });
  test(`${consumer}: optimization cannot amplify beyond the explicit pattern budget`, () => {
    const modulePath = fromConsumer.resolve('minimatch');
    const result = spawnSync(process.execPath, ['-e', `
      const { Minimatch } = require(${JSON.stringify(modulePath)});
      try {
        new Minimatch(Array(8).fill('**/../x').join('/') + '/target.js', {
          optimizationLevel: 2, braceExpandMax: 16
        });
        process.exitCode = 1;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    `], { timeout: 3000, encoding: 'utf8' });
    assert.equal(result.status, 0, `Pattern budget must reject amplification: ${result.stderr || result.error || 'no rejection'}`);
  });
}

test('Jest glob API discovers files and stops an already-aborted traversal', async () => {
  const fromJest = createRequire(require.resolve('jest-config'));
  const glob = fromJest('glob');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-menu-glob-'));
  try {
    fs.mkdirSync(path.join(dir, 'nested'));
    fs.writeFileSync(path.join(dir, 'one.test.js'), '');
    fs.writeFileSync(path.join(dir, 'nested/two.test.js'), '');
    fs.writeFileSync(path.join(dir, 'nested/not-a-test.txt'), '');
    const expected = ['nested/two.test.js', 'one.test.js'];
    assert.deepEqual(glob.sync('**/*.test.js', { cwd: dir }).sort(), expected);
    assert.deepEqual(glob.glob.sync('**/*.test.js', { cwd: dir }).sort(), expected);
    assert.deepEqual(glob.globSync('**/*.test.js', { cwd: dir }).sort(), expected);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(glob.glob('**/*', { cwd: dir, signal: controller.signal }));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Heft Sass compiler API compiles modules and disposes its persistent compiler', async () => {
  const fromHeft = createRequire(require.resolve('@rushstack/heft-sass-plugin'));
  const sass = fromHeft('sass-embedded');
  const compiler = await sass.initAsyncCompiler();
  try {
    const result = await compiler.compileStringAsync('@use "sass:math"; .menu { width: math.div(20px, 2); &:hover { color: red; } }');
    assert.match(result.css, /width: 10px/);
    assert.match(result.css, /\.menu:hover/);
    assert.match(result.css, /color: red/);
  } finally {
    await compiler.dispose();
  }
});
