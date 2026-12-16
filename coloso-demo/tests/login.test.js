import test from 'node:test';
import assert from 'node:assert/strict';
import { findUser } from '../src/users.js';

test('el acceso reconoce al usuario por identificador o nombre, sin tildes ni mayúsculas', () => {
  assert.equal(findUser('martha')?.id, 'martha');
  assert.equal(findUser('Paola')?.id, 'bodega');
  assert.equal(findUser('bodega')?.id, 'bodega');
  assert.equal(findUser('PRODUCCIÓN')?.id, 'produccion');
  assert.equal(findUser('  yazmin ')?.id, 'yazmin');
  assert.equal(findUser('local-2281')?.id, 'local-2281');
  assert.equal(findUser('Gran San 2265')?.id, 'local-2265');
  assert.equal(findUser('nadie'), null);
  assert.equal(findUser(''), null);
});
