'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculate, compare, units } = require('./calculator.js');

const costs = { diesel: 3.90, mpg: 6.5, driver: 0.65, overhead: 0.35, target: 50 };
const a = { gross: 1850, loaded: 470, empty: 60, hours: 21, extras: 35 };
const b = { gross: 1200, loaded: 330, empty: 25, hours: 11, extras: 15 };

test('A matches a hand calculation including all 530 miles', () => {
  assert.deepEqual(calculate(a, costs), {
    gross: 185000, miles: 530, hours: 21,
    loadedRPM: 394, allRPM: 349,
    fuel: 31800, driver: 34450, overhead: 18550, extras: 3500,
    expense: 88300, profit: 96700, hourly: 4605, margin: 52.3, quote: 193300
  });
});

test('a lower gross and all-mile rate can earn more per hour', () => {
  const x = calculate(a, costs), y = calculate(b, costs);
  assert.ok(y.gross < x.gross && y.allRPM < x.allRPM && y.profit < x.profit);
  assert.equal(y.hourly, 5609);
  assert.equal(y.quote, 113300);
  assert.deepEqual(compare(x, y), { best: 'B', gap: 1004 });
  assert.deepEqual(compare(y, x), { best: 'A', gap: 1004 });
});

test('ties at the displayed cent have no winner', () => {
  const x = calculate(a, costs);
  assert.deepEqual(compare(x, calculate({ ...a, gross: 1850.01 }, costs)), { best: null, gap: 0 });
});

test('zero deadhead gives matching loaded and all-mile rates', () => {
  const x = calculate({ ...a, empty: 0 }, costs);
  assert.equal(x.loadedRPM, x.allRPM);
  assert.equal(x.expense, 78700);
});

test('no revenue is a loss with an undefined margin', () => {
  const x = calculate({ ...a, gross: 0 }, costs);
  assert.equal(x.profit, -88300);
  assert.equal(x.hourly, -4205);
  assert.equal(x.margin, null);
});

test('a zero target is break-even, and quoting it covers every cost', () => {
  const x = calculate(a, { ...costs, target: 0 });
  assert.equal(x.quote, x.expense);
  assert.equal(calculate({ ...a, gross: x.quote / 100 }, costs).profit, 0);
});

test('a half-cent cost rounds up and a fractional target is never rounded down', () => {
  const short = { gross: 5, loaded: 1, empty: 0, extras: 0, hours: 1.01 };
  const x = calculate(short, { diesel: 3.005, mpg: 1, driver: 0.005, overhead: 0, target: 1.01 });
  assert.equal(x.fuel, 301);
  assert.equal(x.driver, 1);
  assert.equal(x.quote, 405);
});

test('longer wait lowers hourly profit without changing mileage or total cost', () => {
  const x = calculate(b, costs), y = calculate({ ...b, hours: 22 }, costs);
  assert.equal(y.expense, x.expense);
  assert.equal(y.hourly, 2805);
  assert.equal(y.quote - x.quote, 55000);
});

test('rejects missing, negative, invalid and out-of-range inputs', () => {
  for (const entry of ['', ' ', null, undefined, -1, '10abc', NaN, Infinity, '1e3', '1,000', 1e9]) {
    assert.throws(() => units('gross', entry), RangeError);
  }
  for (const key of ['hours', 'loaded']) {
    assert.throws(() => calculate({ ...a, [key]: 0 }, costs), RangeError);
  }
  assert.throws(() => calculate(b, { ...costs, mpg: 0 }), RangeError);
  assert.throws(() => units('driver', '0.1234'), RangeError);
});

test('fractional miles and rates are accepted as strings', () => {
  const x = calculate({ ...a, loaded: '2.50', empty: '.25', hours: '1.25' },
    { ...costs, driver: '.625', diesel: '3.899' });
  assert.equal(x.miles, 2.75);
  assert.equal(x.fuel, 165);
  assert.equal(x.driver, 172);
  assert.equal(x.quote - x.expense, 6250);
});
