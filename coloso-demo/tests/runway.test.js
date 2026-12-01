import test from 'node:test';
import assert from 'node:assert/strict';
import { frameAtmosphere, runwayChapters } from '../src/runwayMotion.js';
test('film lighting follows real pixels and clamps motion energy', () => {
  const still = new Uint8ClampedArray([20, 100, 180, 255, 20, 100, 180, 255]);
  assert.deepEqual(frameAtmosphere(still, still), { color: '#1464b4', energy: 0 });
  assert.equal(frameAtmosphere(still, new Uint8ClampedArray(8)).energy, 1);
  assert.equal(frameAtmosphere(still).energy, 0);
  assert.equal(frameAtmosphere(new Uint8ClampedArray()).energy, 0);
  assert.ok(runwayChapters.every((c, i) => c.at < 30.36 && (!i || c.at > runwayChapters[i - 1].at)));
});
