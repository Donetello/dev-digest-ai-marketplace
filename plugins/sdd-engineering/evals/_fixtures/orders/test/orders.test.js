import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listOrders } from '../src/orders.js';

test('lists all orders', () => {
  assert.equal(listOrders().length, 2);
});
