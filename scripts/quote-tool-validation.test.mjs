import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../components/native/QuoteTool.tsx', import.meta.url), 'utf8');
// Expose private production helpers only in the in-memory test module.
const { outputText } = ts.transpileModule(`${source}\nexport { dealOf, EMPTY, EXAMPLE };`, {
  fileName: 'QuoteTool.tsx',
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  },
});
const loadModule = new Function('exports', 'require', 'navigator', 'document', outputText);

// Deterministic presentation fixtures keep the monetary arguments and their
// positions visible without depending on the site's localized prose or layout.
const strings = {
  errMoney: 'Invalid USD amount', errVideos: 'Invalid video count', errMonths: 'Invalid months',
  dealA: 'A', dealB: 'B', compare: 'Compare', loadExample: 'Load example',
  copyQuote: 'Copy quote', copied: 'Copied', copyFailed: 'Copy failed', reset: 'Reset',
  quoteLine: '{deal}: {videos} videos; total {total}; rate {rate}; {rights}; {posts}',
  rights: '{months} months', postsLineBrand: 'brand posts', postsLineCreator: 'creator fee {fee}',
  morePerVideo: '{winner} earns {amount} more per video', sameRate: 'Same rate',
  quoteFooter: 'Quote footer',
};
const ui = {
  formatPrice(value, currency, locale) {
    assert.equal(currency, 'USD');
    assert.equal(locale, 'en-US');
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  },
  formatMessage(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
  },
};

function production(hooks = {}, clipboard = {}, document = {}) {
  const exports = {};
  const modules = {
    react: hooks,
    'react/jsx-runtime': require('react/jsx-runtime'),
    '../Layout': { Fields: 'fields', Field: 'field', PrimaryAction: 'button', ToolFrame: 'tool-frame' },
    '../../lib/ui-strings': ui,
  };
  loadModule(exports, (name) => {
    assert.ok(Object.hasOwn(modules, name), `Unexpected component import: ${name}`);
    return modules[name];
  }, { clipboard }, document);
  return exports;
}

const { dealOf, EMPTY, EXAMPLE } = production();
function deal(changes = {}, side = 'a') {
  return dealOf({ ...EXAMPLE, ...changes }, side, strings);
}

for (const [field, property] of [['a_price', 'price'], ['a_posting_fee', 'fee']]) {
  test(`${field}: accepts one entire finite USD amount`, () => {
    for (const [raw, expected] of [
      ['0', 0], ['500', 500], ['  $500  ', 500], ['USD 500', 500], ['500 USD', 500],
      ['usd 1,234,567.89', 1234567.89], ['$1,200.50', 1200.5], ['1,000', 1000],
      ['12.5', 12.5], ['0.50', 0.5], ['.50', 0.5], ['$.50', 0.5],
    ]) {
      const result = deal({ a_posting: '1', [field]: raw });
      assert.deepEqual(result.errors, {}, raw);
      assert.equal(result.deal?.[property], expected, raw);
    }
  });

  test(`${field}: rejects malformed grouping, extra tokens, ranges and non-finite amounts`, () => {
    for (const raw of [
      '€500', 'EUR 500', '500€', '500–600', '$500-$600', '500 to 600', '500 600',
      'about $500', '500 dollars', 'USD $500', '$500 USD', '500 USD USD', '500abc',
      '1,20', '12,34,567', '1234,567', '1,,000', ',500', '500,', '1,000.5,0',
      '1.2.3', '.', '-1', 'NaN', 'Infinity', '-Infinity', '1e309', '9'.repeat(400),
    ]) {
      const result = deal({ a_posting: '1', [field]: raw });
      assert.equal(result.errors[field], strings.errMoney, raw);
      assert.equal(result.deal, undefined, raw);
    }
  });
}

test('blank and conditional fields retain their existing rules', () => {
  assert.deepEqual(dealOf(EMPTY, 'a', strings), { filled: false, errors: {} });
  assert.equal(deal({ a_price: '  ' }).errors.a_price, strings.errMoney);
  assert.equal(deal({ a_videos: '' }).errors.a_videos, strings.errVideos);
  assert.equal(deal({ a_months: '' }).errors.a_months, strings.errMonths);
  for (const fee of ['', '   ', '0']) {
    const result = deal({ a_posting: '1', a_posting_fee: fee });
    assert.equal(result.deal?.fee, 0);
    assert.equal(result.deal?.total, 450);
  }
  for (const fee of ['100', '€500', 'Infinity']) {
    const result = deal({ a_posting: '0', a_posting_fee: fee });
    assert.deepEqual(result.errors, {});
    assert.equal(result.deal?.fee, 0);
    assert.equal(result.deal?.total, 450);
  }
  const overflow = `1${'0'.repeat(308)}`;
  const result = deal({ a_price: overflow, a_posting: '1', a_posting_fee: overflow });
  assert.equal(result.deal, undefined);
  assert.equal(result.errors.a_price, strings.errMoney);
  assert.equal(result.errors.a_posting_fee, strings.errMoney);
});

for (const [field, property, unit, other, max, error] of [
  ['a_videos', 'videos', 'video', 'month', 100, strings.errVideos],
  ['a_months', 'months', 'month', 'video', 120, strings.errMonths],
]) {
  test(`${field}: accepts only the matching integer unit within 1–${max}`, () => {
    for (const [raw, expected] of [
      ['1', 1], [`1 ${unit}`, 1], [`2 ${unit}s`, 2], [` 2 ${unit.toUpperCase()}S `, 2],
      [String(max), max], [`${max} ${unit}s`, max],
    ]) {
      const result = deal({ [field]: raw });
      assert.deepEqual(result.errors, {}, raw);
      assert.equal(result.deal?.[property], expected, raw);
    }
    for (const raw of [
      '', '0', '-1', String(max + 1), `${max + 1} ${unit}s`, '2.0', '2.5', `2.5 ${unit}s`,
      `2 ${other}s`, `2 ${unit}s extra`, `2 ${unit}s ${unit}s`, `2–3 ${unit}s`,
      '2-3', '2 3', '1e1', 'Infinity', 'NaN', '9'.repeat(400),
    ]) {
      const result = deal({ [field]: raw });
      assert.equal(result.errors[field], error, raw);
      assert.equal(result.deal, undefined, raw);
    }
  });
}

// Exercise the component's own render branches and handlers. This small hook
// adapter preserves state and refs across renders; it is not a browser or DOM.
function mount(writeText) {
  const slots = [];
  let cursor = 0;
  const writes = [];
  const legacyAttempts = [];
  const hooks = {
    useId: () => 'test',
    useEffect() {},
    useRef(initial) {
      const index = cursor++;
      return slots[index] ??= { current: initial };
    },
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], (next) => {
        slots[index] = typeof next === 'function' ? next(slots[index]) : next;
      }];
    },
  };
  const { default: QuoteTool } = production(hooks, {
    writeText(text) {
      writes.push(text);
      return writeText?.(text);
    },
  }, {
    createElement(tag) {
      legacyAttempts.push(tag);
      throw new Error('Unexpected legacy copy attempt');
    },
  });
  let root;
  function render() {
    cursor = 0;
    root = QuoteTool({ strings, language: 'en' });
  }
  function all(predicate) {
    const matches = [];
    function visit(node) {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node?.props) return;
      if (predicate(node)) matches.push(node);
      visit(node.props.children);
    }
    visit(root);
    return matches;
  }
  function one(predicate, label) {
    const matches = all(predicate);
    assert.equal(matches.length, 1, label);
    return matches[0];
  }
  const button = (label) => (node) => node.type === 'button' && node.props.children === label;
  const field = (name) => one((node) => node.props.name === name, name);
  const byClass = (name) => all((node) => node.props.className?.split(' ').includes(name));
  render();
  return {
    writes, legacyAttempts, render, all, field, byClass,
    state: () => root.props['data-state'],
    buttons: (label) => all(button(label)),
    click(label) {
      const pending = one(button(label), label).props.onClick();
      render();
      return pending;
    },
    change(name, value) {
      field(name).props.onChange({ currentTarget: { value } });
      render();
    },
    openMore() {
      const [more] = byClass('q-more');
      more.props.onToggle({ target: { open: true } });
      render();
    },
  };
}

const exampleSummary = [
  'A: 3 videos; total $450.00; rate $150.00; 12 months; brand posts',
  'B: 2 videos; total $500.00; rate $250.00; 6 months; creator fee $100.00',
  'B earns $100.00 more per video',
  'Quote footer',
].join('\n');

function assertResults(tool, totals, rates, difference) {
  assert.equal(tool.state(), 'success');
  assert.equal(tool.byClass('q-result').length, 1);
  assert.deepEqual(tool.byClass('q-total').map((node) => node.props.children[0]), totals);
  assert.deepEqual(tool.byClass('q-rate').map((node) => node.props.children[0].props.children), rates);
  assert.deepEqual(tool.byClass('q-diff').map((node) => node.props.children), [difference]);
  assert.equal(tool.buttons(strings.copyQuote).length, 1);
}

function assertInvalid(tool, name, message) {
  assert.equal(tool.state(), 'error');
  const input = tool.field(name);
  assert.equal(input.props['aria-invalid'], true);
  const alerts = tool.all((node) => node.props.role === 'alert' && node.props.id === input.props['aria-describedby']);
  assert.deepEqual(alerts.map((node) => node.props.children), [message]);
  for (const className of ['q-result', 'q-row', 'q-total', 'q-rate', 'q-diff', 'q-copied']) {
    assert.equal(tool.byClass(className).length, 0, className);
  }
  assert.equal(tool.all((node) => 'data-tool-output' in node.props).length, 0);
  assert.equal(tool.buttons(strings.copyQuote).length, 0);
}

test('built-in example adds the posting fee once and sends the complete comparison to writeText', async () => {
  const a = deal({}, 'a').deal;
  const b = deal({}, 'b').deal;
  assert.deepEqual([a.total, a.rate, b.price, b.fee, b.total, b.rate], [450, 150, 400, 100, 500, 250]);
  const tool = mount();
  assert.equal(tool.state(), 'idle');
  assert.equal(tool.buttons(strings.copyQuote).length, 0);
  tool.click(strings.loadExample);
  assertResults(tool, ['$450.00', '$500.00'], ['$150.00', '$250.00'], 'B earns $100.00 more per video');
  await tool.click(strings.copyQuote);
  tool.render();
  assert.deepEqual(tool.writes, [exampleSummary]);
  assert.equal(tool.byClass('q-copied').length, 1);
  assert.deepEqual(tool.legacyAttempts, []);
});

test('decimal USD input preserves cents in totals, per-video rates and copied summary', async () => {
  const tool = mount();
  tool.click(strings.loadExample);
  tool.change('a_price', '$1,200.50');
  tool.change('a_videos', '2 videos');
  assertResults(tool, ['$1,200.50', '$500.00'], ['$600.25', '$250.00'], 'A earns $350.25 more per video');
  await tool.click(strings.copyQuote);
  assert.deepEqual(tool.writes, [[
    'A: 2 videos; total $1,200.50; rate $600.25; 12 months; brand posts',
    'B: 2 videos; total $500.00; rate $250.00; 6 months; creator fee $100.00',
    'A earns $350.25 more per video',
    'Quote footer',
  ].join('\n')]);
});

for (const [name, invalid, fixed, message] of [
  ['a_price', '€500', 'USD 450', strings.errMoney],
  ['a_videos', '2–3 videos', '3 videos', strings.errVideos],
  ['b_posting_fee', '100-200', '$100', strings.errMoney],
  ['b_months', '6 videos', '6 months', strings.errMonths],
  ['b_price', '', '400', strings.errMoney],
]) {
  test(`${name}: valid → invalid removes comparison and copy action → correction restores both`, async () => {
    const tool = mount();
    tool.click(strings.loadExample);
    tool.openMore();
    await tool.click(strings.copyQuote);
    tool.render();
    assert.equal(tool.byClass('q-copied').length, 1);
    tool.change(name, invalid);
    assertInvalid(tool, name, message);
    tool.click(strings.compare);
    assertInvalid(tool, name, message);
    assert.deepEqual(tool.writes, [exampleSummary]);
    assert.deepEqual(tool.legacyAttempts, []);
    tool.change(name, fixed);
    assert.equal(tool.field(name).props['aria-invalid'], false);
    assert.equal(tool.byClass('q-copied').length, 0);
    assertResults(tool, ['$450.00', '$500.00'], ['$150.00', '$250.00'], 'B earns $100.00 more per video');
    await tool.click(strings.copyQuote);
    assert.deepEqual(tool.writes, [exampleSummary, exampleSummary]);
  });
}

test('switching who posts activates or ignores a malformed posting fee immediately', () => {
  const tool = mount();
  tool.click(strings.loadExample);
  tool.openMore();
  tool.change('a_posting_fee', '€500');
  assert.equal(tool.state(), 'success');
  tool.change('a_posting', '1');
  assertInvalid(tool, 'a_posting_fee', strings.errMoney);
  tool.change('a_posting', '0');
  assertResults(tool, ['$450.00', '$500.00'], ['$150.00', '$250.00'], 'B earns $100.00 more per video');
  assert.deepEqual(tool.writes, []);
});

for (const outcome of ['resolve', 'reject']) {
  test(`stale clipboard ${outcome} cannot restore copy status or retry an outdated summary`, async () => {
    const pending = Promise.withResolvers();
    const tool = mount(() => pending.promise);
    tool.click(strings.loadExample);
    const copying = tool.click(strings.copyQuote);
    tool.change('a_price', '€500');
    assertInvalid(tool, 'a_price', strings.errMoney);
    pending[outcome](new Error('clipboard unavailable'));
    await copying;
    tool.render();
    assertInvalid(tool, 'a_price', strings.errMoney);
    tool.change('a_price', '450');
    assert.equal(tool.state(), 'success');
    assert.equal(tool.byClass('q-copied').length, 0);
    assert.equal(tool.byClass('q-error').length, 0);
    assert.deepEqual(tool.writes, [exampleSummary]);
    assert.deepEqual(tool.legacyAttempts, []);
  });
}
