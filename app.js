'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const sides = ['a', 'b'];
  const tripFields = [
    // key, label, hint, prefix, suffix, Load A, Load B
    ['lane', 'Destination', 'Optional', '', '', 'Atlanta', 'Nashville'],
    ['gross', 'Gross pay', 'All-in rate', '$', '', '1850', '1200'],
    ['loaded', 'Loaded miles', '', '', 'mi', '470', '330'],
    ['empty', 'Deadhead', 'Empty miles', '', 'mi', '60', '25'],
    ['hours', 'Trip time', 'Include waiting', '', 'hr', '21', '11'],
    ['extras', 'Tolls & extras', 'Per trip', '$', '', '35', '15']
  ];
  const costFields = [
    ['diesel', 'Diesel price', '$', '/ gal', '3.90'],
    ['mpg', 'Fuel economy', '', 'mpg', '6.5'],
    ['driver', 'Driver pay', '$', '/ mi', '0.65'],
    ['overhead', 'Other truck costs', '$', '/ mi', '0.35']
  ];
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money = cents => dollars.format(cents / 100);
  const percent = n => n === null ? '—' : n.toFixed(1) + '%';
  const distance = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' mi';
  const metrics = [
    ['loadedRPM', 'Loaded RPM'],
    ['allRPM', 'All-mile RPM', 'end'],
    ['fuel', 'Fuel', 'divider'],
    ['driver', 'Driver pay'],
    ['overhead', 'Truck costs'],
    ['extras', 'Tolls & extras'],
    ['expense', 'Total costs', 'strong end'],
    ['profit', 'Est. profit', 'strong divider'],
    ['margin', 'Profit margin', '', percent],
    ['hourly', 'Profit / hour', 'strong focus']
  ];

  // All markup here comes from the fixed labels above. User text is only
  // written to textContent, form values or the clipboard.
  function input(key, label, prefix, suffix, sample, side = '') {
    const id = side ? side + '-' + key : key;
    const caption = side ? 'Load ' + side.toUpperCase() + ' ' + label : label;
    const kind = key === 'lane' ? 'maxlength="42"' : 'inputmode="decimal" maxlength="14" required';
    return '<label class="field ' + key + '">' +
      (side ? '' : '<span class="caption">' + label + '</span>') +
      '<span class="box">' +
      (prefix ? '<span class="unit">' + prefix + '</span>' : '') +
      '<input type="text" ' + kind + ' id="' + id + '" aria-label="' + caption +
      '" aria-describedby="' + id + '-error" value="' + sample + '" autocomplete="off" spellcheck="false">' +
      (suffix ? '<span class="unit">' + suffix + '</span>' : '') +
      '</span><span class="error" id="' + id + '-error"></span></label>';
  }

  $('fields').innerHTML = tripFields.map(([key, label, hint, prefix, suffix, a, b]) =>
    '<div class="input-row"><div class="row-title">' + label +
    (hint ? '<small>' + hint + '</small>' : '') + '</div>' +
    input(key, label, prefix, suffix, a, 'a') + input(key, label, prefix, suffix, b, 'b') + '</div>'
  ).join('');
  $('cost-fields').innerHTML = costFields.map(field => input(...field)).join('');
  $('goal').innerHTML = input('target', 'Target profit per hour', '$', '/ hr', '50');
  $('rows').innerHTML = metrics.map(([key, label, style = '']) =>
    '<tr class="' + style + '"><th scope="row">' + label + '</th>' +
    sides.map(s => '<td><span id="' + s + '-value-' + key + '"></span></td>').join('') + '</tr>'
  ).join('');

  function read(key, side = '') {
    const el = $(side ? side + '-' + key : key);
    const raw = el.value.trim();
    if (key === 'lane') return raw;
    let error = '';
    try { Freight.units(key, raw); }
    catch (err) { error = err.message; }
    el.setAttribute('aria-invalid', String(!!error));
    el.closest('.field').classList.toggle('invalid', !!error);
    $(el.id + '-error').textContent = error;
    return error ? null : raw;
  }

  function paint(side, result, winner) {
    $(side + '-miles').textContent = result ? distance(result.miles) : '—';
    $(side + '-quote').textContent = result && result.quote !== null ? money(result.quote) : '—';
    for (const [key, , , format = money] of metrics) {
      const cell = $(side + '-value-' + key);
      cell.textContent = result ? format(result[key]) : '—';
      cell.classList.toggle('loss', !!result && result[key] < 0);
      cell.classList.toggle('value-best', !!result && key === 'hourly' &&
        result.hourly > 0 && side.toUpperCase() === winner);
    }
  }

  function describe(results, comparison) {
    if (!comparison) {
      const single = results.a || results.b;
      if (!single) return ['Hourly comparison', 'Check inputs', 'Fix the highlighted fields to compare loads.'];
      return ['One load calculated', results.a ? 'Load A' : 'Load B', money(single.hourly) + ' per hour'];
    }
    if (!comparison.best) return ['Profit per hour', 'Same return', money(results.a.hourly) + ' per hour on both loads'];
    const best = results[comparison.best.toLowerCase()];
    if (best.hourly < 0) return ['Both loads lose money', 'Load ' + comparison.best, 'Loses ' + money(comparison.gap) + ' less per hour'];
    return [best.hourly === 0 ? 'Closest to break-even' : 'Higher profit per hour',
      'Load ' + comparison.best, money(comparison.gap) + ' more per hour'];
  }

  let summary = '';
  let copyTimer;
  function update() {
    const costs = Object.fromEntries(costFields.map(([key]) => [key, read(key)]));
    const target = read('target');
    const loads = {}, results = {};
    for (const s of sides) {
      const load = Object.fromEntries(tripFields.map(([key]) => [key, read(key, s)]));
      loads[s] = load;
      if ([...Object.values(costs), ...Object.values(load)].includes(null)) continue;
      results[s] = Freight.calculate(load, { ...costs, target: target ?? 0 });
      if (target === null) results[s].quote = null;
    }
    const comparison = results.a && results.b ? Freight.compare(results.a, results.b) : null;
    for (const s of sides) paint(s, results[s], comparison?.best);
    const [title, name, reason] = describe(results, comparison);
    $('verdict').textContent = title;
    $('winner').textContent = name;
    $('reason').textContent = reason;
    $('copy').disabled = !comparison || target === null;
    $('copy-label').textContent = 'Copy summary';
    summary = '';
    if ($('copy').disabled) return;

    const lines = ['Freight comparison (USD)', title + ' · ' + name + ' · ' + reason];
    for (const s of sides) {
      const x = results[s], l = loads[s];
      lines.push('', 'Load ' + s.toUpperCase() + (l.lane ? ' · ' + l.lane : ''),
        money(x.gross) + ' gross · ' + distance(x.miles) + ' including ' + l.empty + ' empty · ' + x.hours + ' hr',
        money(x.allRPM) + '/mi all miles · ' + money(x.expense) + ' costs incl. ' + money(x.extras) + ' extras',
        money(x.profit) + ' est. profit · ' + money(x.hourly) + '/hr',
        'Quote for ' + money(Freight.units('target', target)) + '/hr · ' + money(x.quote));
    }
    lines.push('', 'Diesel $' + costs.diesel + '/gal · ' + costs.mpg + ' MPG',
      'Driver $' + costs.driver + '/mi · Other truck costs $' + costs.overhead + '/mi');
    summary = lines.join('\n');
  }

  const inputs = document.querySelectorAll('.workspace input');
  for (const el of inputs) {
    el.addEventListener('input', update);
    el.addEventListener('focus', () => el.select());
  }

  $('reset').addEventListener('click', () => {
    for (const el of inputs) el.value = el.defaultValue;
    update();
  });
  $('open-guide').addEventListener('click', () => $('guide').showModal());
  $('copy').addEventListener('click', async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      $('copy-label').textContent = 'Copied!';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { $('copy-label').textContent = 'Copy summary'; }, 1800);
    } catch {
      const area = $('manual-copy').querySelector('textarea');
      area.value = summary;
      $('manual-copy').showModal();
      area.select();
    }
  });

  update();
})();
