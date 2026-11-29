const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadCore() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'putt-core.js'), 'utf8');
  const sandbox = {
    Float32Array, Uint8Array, Uint16Array, Int32Array, DataView, ArrayBuffer,
    TextDecoder, JSON, Math, Date, parseInt, parseFloat, isFinite, isNaN,
    Infinity, NaN, Number, String, Object, Array, Map, Set, console
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'putt-core.js' });
  return sandbox.PuttCore;
}

function expectMake(core, ball, hole, power) {
  const sol = core.solveAimAngle(ball, hole, power);
  expect(sol.missed, 'power ' + power + ' missed').toBe(false);
  const path = sol.sinkPath;
  const end = path[path.length - 1];
  const prev = path[path.length - 2];
  expect(Math.hypot(end.x - hole.x, end.z - hole.z)).toBeLessThan(0.021);
  expect(Math.hypot(prev.x - hole.x, prev.z - hole.z)).toBeLessThan(0.25);
  const rolled = core.simulatePuttWithAim(ball, sol.aimAngle, power, 22, hole, 0.08, sol.v0, true);
  expect(rolled.captureIndex).not.toBeNull();
  return sol;
}

test('make lines end in the hole on flat, sloped, and grid greens', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'solver runs once');
  test.setTimeout(120000);
  const core = loadCore();
  core.stimp = 10;

  core.selectedPreset = { id: 'zero', kind: 'fn', name: 'Level', heightField: () => 0 };
  const straight = expectMake(core, { x: 0, z: 1.5 }, { x: 0, z: -1.5 }, 50);
  expect(straight.aimOffset).toBeLessThan(0.2);
  expectMake(core, { x: 0, z: 2 }, { x: 0, z: -2 }, 25);
  expectMake(core, { x: 0, z: 1.2 }, { x: 0, z: -1.2 }, 80);
  const angled = expectMake(core, { x: -1, z: 1.2 }, { x: 1.1, z: -0.8 }, 50);
  expect(angled.aimOffset).toBeLessThan(0.2);

  core.selectedPreset = core.PRESETS.find((preset) => preset.id === 'slope-rl');
  const soft = expectMake(core, { x: 0, z: 1.6 }, { x: 0, z: -1.6 }, 25);
  const hard = expectMake(core, { x: 0, z: 1.6 }, { x: 0, z: -1.6 }, 80);
  expect(soft.aimOffset).toBeGreaterThan(0.05);
  expect(soft.aimOffset).toBeGreaterThan(hard.aimOffset - 0.01);

  core.selectedPreset = { id: 'up', kind: 'fn', name: 'Uphill', heightField: (x, z) => -z * 0.02 };
  expectMake(core, { x: 0, z: 1.2 }, { x: 0, z: -1.2 }, 50);
  core.selectedPreset = { id: 'down', kind: 'fn', name: 'Downhill', heightField: (x, z) => z * 0.02 };
  expectMake(core, { x: 0, z: 1.2 }, { x: 0, z: -1.2 }, 25);

  const cols = 40, rows = 60;
  const heights = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) heights.push(c * 2.5);
  const mask = Array.from({ length: rows }, () => '1'.repeat(cols));
  core.selectedPreset = core.makeGridGreen({
    name: 'Grid sidehill',
    cols, rows, cellSize: 0.1,
    origin: { x: -2, z: -3 },
    heightUnits: 'mm',
    heights, mask
  }, 'grid-test');
  const grid = expectMake(core, { x: 0, z: 1 }, { x: 0, z: -1 }, 50);
  expect(grid.aimOffset).toBeGreaterThan(0.03);
});
