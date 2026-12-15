const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync(process.env.MUSIC_CUE_SOURCE || 'src/index.template.html', 'utf8');
function runtime(name) {
  const body = source.match(new RegExp('^      function ' + name + '\\([\\s\\S]*?\\n      \\}', 'm'));
  assert.ok(body, name + ' is a runtime function');
  return body[0];
}

function find(cues, query) {
  return new Function('cues', 'query', runtime('cueJumpMatches') + '\nreturn cueJumpMatches(cues, query)')(cues, query);
}

test('Jump: titles, width/case, kana composition, duplicates and literal punctuation', () => {
  const cues = ['Ｓｔａｇｅ　Ａ', 'Stage B', 'アナウンス', 'アナウンス', '音楽 [1]', 'ガイド'].map(name => Object.freeze({ name }));
  Object.freeze(cues);
  assert.deepEqual(find(cues, '　stage A ').map(r => r.cue), [cues[0]]);
  assert.deepEqual(find(cues, 'ステージ'), []);
  assert.deepEqual(find(cues, '　ｱﾅｳ　').map(r => r.number), [3, 4]);
  assert.deepEqual(find(cues, 'カ\u3099').map(r => r.number), [6]);
  assert.deepEqual(find(cues, '[1]').map(r => r.number), [5]);
  assert.deepEqual(find(cues, '').map(r => r.cue), cues);
  assert.deepEqual(find([], '1'), []);
});

test('Jump: use fresh displayed numbers, not saved order, assigned keys or filtered positions', () => {
  const cues = Array.from({length: 110}, (_, i) => ({name: 'Clip ' + (i + 1), order: i, shortcut: i === 2 ? '7' : ''}));
  [cues[6], cues[98]] = [cues[98], cues[6]];
  for (const query of ['7', '07', ' ＃０７ ', '#7']) {
    const matches = find(cues, query);
    assert.equal(matches[0].cue, cues[6]);
    assert.equal(matches[0].number, 7);
    assert.equal(matches[0].byNumber, true);
    assert.equal(matches.filter(row => row.cue === cues[6]).length, 1);
  }
  assert.deepEqual(find(cues, 'Clip 7').map(row => row.number), [70,71,72,73,74,75,76,77,78,79,99]);
  assert.equal(find(cues, '100')[0].cue, cues[99]);
  assert.deepEqual(find(cues, '#111'), []);
  assert.deepEqual(find(cues, '#0'), []);
});

test('Jump: navigation uses the space above a fixed transport, not the short editor’s inline player', () => {
  for (const [height, header, fixed, playerTop, cueHeight, minY, maxY, toastBottom] of [
    [900, 65, true, 798, 180, 65, 618],
    [568, 61, true, 325, 168, 61, 157],
    [252, 0, true, 126, 176, 0, 20],
    [252, 61, false, 0, 155, 61, 97],
    [252, 61, false, 0, 155, 110, 125, 109]
  ]) {
    const el = { getBoundingClientRect: () => ({ top: 9200, height: cueHeight }) };
    const bar = { getBoundingClientRect: () => ({ top: playerTop }) };
    const window = { innerHeight: height, scrollBy(options) { this.options = options; } };
    const $ = selector => selector === '.app-header'
      ? { getBoundingClientRect: () => ({ bottom: header }) }
      : toastBottom ? { getBoundingClientRect: () => ({ top: 68, bottom: toastBottom }) } : null;
    new Function('window', 'playerBar', 'getComputedStyle', '$', 'target',
      runtime('scrollToCue') + '\nscrollToCue(target)')(window, bar, () => ({position: fixed ? 'fixed' : 'static'}), $, el);
    assert.equal(window.options.behavior, 'instant');
    const newTop = 9200 - window.options.top;
    assert.ok(newTop >= minY && newTop <= maxY, 'cue title should be visible: ' + newTop);
  }
});
