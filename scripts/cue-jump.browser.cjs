'use strict';
// Run with Playwright after the standalone build: node scripts/cue-jump.browser.cjs
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

function wav(seconds) {
  const data = Buffer.alloc(44 + seconds * 16000);
  data.write('RIFF', 0); data.writeUInt32LE(data.length - 8, 4);
  data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(8000, 24); data.writeUInt32LE(16000, 28);
  data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(data.length - 44, 40);
  return data;
}

async function run(browser, file, locale) {
  const context = await browser.newContext({locale, viewport: {width: 1360, height: 900}, hasTouch: true});
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', e => failures.push(e.message));
  page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
  page.on('request', req => { if (/^https?:/.test(req.url())) failures.push(req.url()); });
  await page.goto(pathToFileURL(file).href);
  const jump = page.locator('#cueJumpButton');
  const input = page.locator('#cueJumpInput');
  const results = page.locator('#cueJumpResults button');
  await page.locator('#dropZone:enabled').waitFor();
  assert.equal(await jump.isVisible(), false);
  const short = wav(.1);
  const names = new Map([[1, 'Intro'], [2, 'Break'], [3, 'アナウンス'], [73, 'アナウンス'],
    [92, 'Ｆｉｎａｌｅ'], [99, '<em>Title</em>'.repeat(8)]]);
  const files = Array.from({length:101}, (_,i) => ({
    name: (names.get(i + 1) || 'Clip ' + (i + 1)) + '.wav', mimeType: 'audio/wav', buffer: i < 2 ? wav(90) : short
  }));
  await page.locator('#audioInput').setInputFiles(files);
  await page.waitForFunction(() => document.querySelectorAll('#cueGrid .cue-play:enabled').length === 101, null, {timeout: 90000});
  const originalOrder = await page.locator('#cueGrid .cue-name').allTextContents();
  assert.equal(await jump.getAttribute('aria-label'), locale === 'ja' ? '再生ボタンへ移動' : 'Jump to cue');
  const checkTarget = async number => {
    await page.waitForFunction(() => !document.querySelector('#cueJumpDialog').open);
    const info = await page.evaluate(() => {
      const focused = document.activeElement;
      const title = focused.querySelector('.cue-name')?.getBoundingClientRect();
      const player = document.querySelector('#playerBar');
      return {
        order: Number(focused.querySelector('.cue-order')?.textContent),
        top: title?.top, bottom: title?.bottom, width: title?.width,
        header: document.querySelector('.app-header').getBoundingClientRect().bottom,
        player: getComputedStyle(player).position === 'fixed' ? player.getBoundingClientRect().top : innerHeight,
        scrollY, overflow: document.documentElement.scrollWidth > innerWidth,
        focused: focused.matches('.cue-play:focus, .cue-card:focus')
      };
    });
    assert.equal(info.order, number, JSON.stringify(info));
    assert.ok(info.focused && info.width > 0 && info.top >= info.header && info.top < info.player, JSON.stringify(info));
    if (number >= 73) assert.ok(info.scrollY > 1000, JSON.stringify(info));
    assert.equal(info.overflow, false);
    return info;
  };
  const finishAfterJump = async (name, scenario) => {
    await page.waitForFunction(() => !document.querySelector('#fadeStopButton').disabled);
    assert.equal(await page.locator('#nowName').textContent(), name);
    const next = await page.locator('#nextCueName').textContent();
    assert.ok(next.includes(originalOrder[originalOrder.indexOf(name) + 1]), next);
    await jump.press('Enter');
    await input.fill('#73');
    await page.keyboard.down('Enter');
    const before = await checkTarget(73);
    await page.locator('#timelineSlider').evaluate(slider => {
      slider.value = String(Number(slider.max) - .08);
      slider.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(ended => document.querySelector('#nowState').textContent === ended,
      locale === 'ja' ? '再生完了' : 'Finished');
    // The grid has been rebuilt. Repeating Enter must not play the focused cue.
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    const after = await checkTarget(73);
    assert.ok(after.bottom <= after.player, JSON.stringify(after));
    assert.equal(after.scrollY, before.scrollY, scenario);
    assert.equal(await page.locator('#nowName').textContent(), name);
    assert.equal(await page.locator('#nextCueName').textContent(), next);
    assert.equal(await page.locator('.cue-play[aria-pressed="true"]').count(), 0);
    console.log(file, locale, scenario, 'OK');
  };

  await jump.press('Enter');
  assert.equal(await input.evaluate(el => el === document.activeElement), true);
  assert.equal(await results.count(), 101);
  await input.fill('＃０９２');
  for (const guard of [{isComposing: true}, {keyCode: 229}, {repeat: true}]) {
    await input.dispatchEvent('keydown', {key:'Enter', ...guard});
    assert.ok(await input.isVisible());
  }
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // native auto-repeat must not start the newly focused cue
  await page.keyboard.up('Enter');
  await checkTarget(92);
  assert.equal(await page.locator('.cue-card.is-active').count(), 0);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.cue-play:focus .cue-order').textContent(), '93');
  await page.locator('#nextCueButton').press('Enter');
  await finishAfterJump('Intro', 'end before opening editor');
  const editBreak = page.locator('.cue-card').nth(1).locator('.cue-tool-button').nth(1);
  await editBreak.press('Enter');
  await page.locator('#cancelCueEditButton').press('Enter');
  await page.locator('#nextCueButton').press('Enter');
  await finishAfterJump('Break', 'end after cancelling editor');
  await editBreak.press('Enter');
  await page.locator('#cueNameInput:focus').waitFor();
  await page.locator('#cueShortcutInput').press('n');
  assert.equal(await page.locator('#cueShortcutInput').inputValue(), 'N');
  await page.locator('#saveCueEditButton').press('Enter');
  await page.locator('#masterVolumeSlider').fill('42');
  await page.locator('#cueGrid .cue-play').first().press('Enter');
  // aria-pressed also covers a pending play intent. Snapshot only once playback is advancing.
  await page.waitForFunction(() => !document.querySelector('#fadeStopButton').disabled &&
    Number(document.querySelector('#timelineSlider').value) > 0);
  const snapshot = async () => page.evaluate(() => [
    document.querySelector('#nowName').textContent, document.querySelector('#nowState').textContent,
    document.querySelector('#nextCueName').textContent, document.querySelector('#masterVolumeSlider').value,
    document.querySelector('.cue-play[aria-pressed=true] .cue-name')?.textContent
  ]);
  const playing = await snapshot();
  assert.equal(playing[4], 'Intro');
  await jump.tap();
  await page.keyboard.type('nrf 12');
  await page.keyboard.press('Enter');
  assert.equal(await results.count(), 0);
  assert.equal(await page.locator('#cueJumpStatus').textContent(), locale === 'ja' ? '該当する曲がありません。' : 'No matching cues.');
  assert.deepEqual(await snapshot(), playing);
  await page.keyboard.press('Escape');
  assert.ok(await jump.evaluate(el => document.activeElement === el));
  await jump.tap();
  assert.equal(await input.inputValue(), '');
  await input.fill('ｱﾅｳ');
  assert.equal(await results.count(), 2);
  await page.keyboard.press('Enter');
  assert.ok(await results.first().evaluate(el => document.activeElement === el));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await checkTarget(73);
  assert.deepEqual(await snapshot(), playing);
  await jump.tap();
  await page.locator('#closeCueJumpButton').tap();
  await jump.tap();
  await page.mouse.click(2, 2);
  assert.ok(!await input.isVisible());

  for (const live of [false, true]) {
    if (live) await page.locator('#enterLiveModeButton').press('Enter');
    for (const [width,height] of [[320,568],[393,252],[844,390],[1360,900]]) {
      await page.setViewportSize({width,height});
      await jump.tap();
      await input.fill('<em>');
      assert.equal(await results.locator('em').count(), 0);
      assert.equal(await results.count(), 1);
      assert.ok(await page.locator('#cueJumpDialog').evaluate(el => {
        const r = el.getBoundingClientRect();
        const results = document.querySelector('#cueJumpResults');
        return r.top >= 0 && r.bottom <= innerHeight && results.clientHeight >= 44 && results.scrollWidth <= results.clientWidth;
      }));
      await input.fill('ＦinＡle');
      await results.first().tap();
      await checkTarget(92);
      await jump.tap();
      await input.fill('101');
      await input.press('Enter');
      await checkTarget(101);
      assert.deepEqual(await snapshot(), playing);
      assert.deepEqual(await page.locator('#cueGrid .cue-name').allTextContents(), originalOrder);
      console.log(file, locale, live ? 'live' : 'edit', width, height, 'OK');
    }
  }
  await page.keyboard.press('n');
  await finishAfterJump('Break', 'end in Playback view after saving shortcut');
  assert.deepEqual(failures, []);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    await run(browser, 'dist/index.html', 'ja');
    await run(browser, 'dist/index.self-extract.html', 'en');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
