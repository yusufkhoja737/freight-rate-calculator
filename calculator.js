'use strict';

// Normalize human inputs to integer units. Amounts and results are in USD cents
// unless named otherwise. Distance and duration accept hundredths. Per-mile
// costs accept mills ($0.001). Each expense is rounded once per load.
const Freight = (() => {
  const specs = {
    gross:     [2, 0, 1000000],
    loaded:    [2, 0.01, 100000],
    empty:     [2, 0, 100000],
    hours:     [2, 0.01, 10000],
    extras:    [2, 0, 1000000],
    diesel:    [3, 0, 100],
    mpg:       [2, 0.1, 100],
    driver:    [3, 0, 100],
    overhead:  [3, 0, 100],
    target:    [2, 0, 10000]
  };

  function units(field, value) {
    const [digits, low, high] = specs[field];
    const raw = String(value ?? '').trim();
    if (!raw) throw new RangeError('Enter a value.');
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) {
      throw new RangeError('Use a nonnegative number.');
    }
    if ((raw.split('.')[1] || '').length > digits) {
      throw new RangeError('Use up to ' + digits + ' decimal places.');
    }
    const n = Number(raw);
    if (n < low || n > high) {
      throw new RangeError('Enter ' + low + ' to ' + high + '.');
    }
    return Math.round(n * 10 ** digits);
  }

  const round = (numerator, denominator) =>
    Math.sign(numerator) * Math.floor(Math.abs(numerator) / denominator + 0.5) || 0;

  function calculate(load, costs) {
    const gross = units('gross', load.gross);
    const loaded = units('loaded', load.loaded);
    const distance = loaded + units('empty', load.empty);
    const hours = units('hours', load.hours);
    const extras = units('extras', load.extras);
    const mpg = units('mpg', costs.mpg);
    const fuel = round(distance * units('diesel', costs.diesel), mpg * 10);
    const driver = round(distance * units('driver', costs.driver), 1000);
    const overhead = round(distance * units('overhead', costs.overhead), 1000);
    const expense = fuel + driver + overhead + extras;
    const profit = gross - expense;
    return {
      gross, miles: distance / 100, hours: hours / 100,
      loadedRPM: round(gross * 100, loaded),
      allRPM: round(gross * 100, distance),
      fuel, driver, overhead, extras, expense, profit,
      hourly: round(profit * 100, hours),
      margin: gross ? round(profit * 1000, gross) / 10 : null,
      // Round the needed revenue upward so a fractional cent never underquotes.
      quote: expense + Math.ceil(units('target', costs.target) * hours / 100)
    };
  }

  function compare(a, b) {
    const diff = a.hourly - b.hourly;
    return { best: diff > 0 ? 'A' : diff < 0 ? 'B' : null, gap: Math.abs(diff) };
  }

  return Object.freeze({ units, calculate, compare });
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Freight;
