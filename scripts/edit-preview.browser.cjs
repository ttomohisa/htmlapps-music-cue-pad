'use strict';
// Optional signal-level check using the same Playwright setup as music-export.browser.cjs.
// Run after build-standalone.ps1. No microphone, speaker capture or external fixtures.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

function sineWav() {
  const rate = 44100, samples = rate * 6;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8); bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    bytes.writeInt16LE(Math.round(16384 * Math.sin(2 * Math.PI * 440 * i / rate)), 44 + i * 2);
  }
  return { name: 'tone.wav', mimeType: 'audio/wav', buffer: bytes };
}

function observeOutput() {
  // Tap the actual destination input in parallel, after the cue and Master gains.
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function(target, ...rest) {
    const result = connect.call(this, target, ...rest);
    if (target === this.context.destination) {
      const analyser = this.context.createAnalyser();
      const samples = new Float32Array(analyser.fftSize);
      connect.call(this, analyser);
      window.outputRms = () => {
        analyser.getFloatTimeDomainData(samples);
        return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
      };
    }
    return result;
  };
  window.media = [];
  window.Audio = class extends Audio {
    constructor(...args) { super(...args); window.media.push(this); }
  };
}

async function check(browser, file, locale, width) {
  const page = await browser.newPage({ locale, viewport: { width, height: width === 320 ? 568 : 900 } });
  page.setDefaultTimeout(8000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', req => { if (/^https?:/i.test(req.url())) failures.push(req.url()); });
  try {
    await page.addInitScript(observeOutput);
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', 'dist', file)).href);
    await page.locator('#audioInput:not([disabled])').setInputFiles([sineWav(), { ...sineWav(), name: 'other.wav' }]);
    await page.locator('.cue-play:not([disabled])').nth(1).waitFor();
    const slider = (id, value) => page.locator('#' + id).evaluate((el, value) => {
      el.value = String(value); el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await slider('masterVolumeSlider', 0);
    await page.locator('.cue-play').first().click();
    await page.waitForFunction(() => window.media[0].currentTime > .15);
    const edit = page.locator('.cue-card').nth(1).getByRole('button', { name: locale === 'ja' ? '編集' : 'Edit', exact: true });
    await edit.click();
    const settings = page.locator('#previewSettingsButton');
    const close = await page.locator('#closeCueEditButton').boundingBox();
    assert.ok(close.width >= 44 && close.height >= 44, 'close target stays reachable');
    assert.equal(await settings.textContent(), locale === 'ja' ? '設定どおり試聴' : 'Preview settings');
    assert.ok(await settings.evaluate(button => {
      const form = document.querySelector('#cueEditDialog .edit-form');
      return form.scrollWidth === form.clientWidth && button.getBoundingClientRect().bottom <= innerHeight;
    }), 'settings preview stays reachable without horizontal scrolling');
    // A sticky overlay can hide keyboard focus even though all buttons fit.
    await page.focus('#cueNameInput');
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const reached = await page.evaluate(() => {
        const node = document.activeElement;
        const rect = node.getBoundingClientRect();
        const actions = document.querySelector('.edit-actions').getBoundingClientRect();
        return { id: node.id, clear: rect.top + rect.height / 2 < actions.top || node.id === 'previewSettingsButton' };
      });
      assert.ok(reached.clear, 'editor keyboard focus remains above actions: ' + reached.id);
      if (reached.id === 'previewSettingsButton') break;
    }
    assert.equal(await page.evaluate(() => document.activeElement.id), 'previewSettingsButton');
    await page.fill('#cueStartInput', '1');
    await page.fill('#cueEndInput', '0.5');
    assert.equal(await settings.isDisabled(), true);
    await slider('cueVolumeInput', 0);
    await slider('previewRange', 3.5);
    await page.locator('#previewPlayButton').click();
    await page.waitForFunction(() => window.media[1].currentTime > 3.65);
    const pausedAt = await page.evaluate(() => window.media[0].currentTime);
    assert.equal(await page.evaluate(() => window.media[0].paused), true);
    assert.equal(await page.evaluate(() => window.outputRms()), 0, 'Master zero mutes source');
    await slider('masterVolumeSlider', 40);
    // Let the analyser replace a full 2048-sample window of silence after unmuting.
    const cursor = await page.evaluate(() => window.media[1].currentTime);
    await page.waitForFunction(t => window.media[1].currentTime > t + .12, cursor);
    const source = await page.evaluate(() => window.outputRms());
    assert.ok(Math.abs(source - Math.SQRT1_2 * .5 * .4) < .008, 'source ignores draft gain: ' + source);
    await page.fill('#cueEndInput', '3');
    // WebKit can drop the first click if normalizing a time field replaces the button text node.
    await settings.evaluate(button => { window.previewLabelNode = button.firstChild; });
    await page.locator('#cueVolumeInput').focus();
    assert.ok(await settings.evaluate(button => button.firstChild === window.previewLabelNode));
    await slider('cueVolumeInput', 50);
    await page.selectOption('#cueFadeInInput', '0.5');
    await page.selectOption('#cueFadeOutInput', '0.5');
    await page.check('#cueLoopInput');
    await settings.press('Enter');
    await page.waitForFunction(() => window.media[1].currentTime > 1.05 && window.media[1].currentTime < 2);
    const readings = await page.evaluate(async () => {
      const audio = window.media[1], points = [];
      const deadline = performance.now() + 4000;
      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        const t = audio.currentTime;
        if (points.length && t < points.at(-1).t - 1) return { loopStart: t, points };
        points.push({ t, rms: window.outputRms() });
      }
      throw new Error('unsaved Loop did not restart');
    });
    assert.ok(Math.abs(readings.loopStart - 1) < .1, 'returns to unsaved Start');
    const at = (from, to) => {
      const set = readings.points.filter(({t}) => t >= from && t < to);
      assert.ok(set.length, 'audio readings at ' + from);
      return set.reduce((sum, point) => sum + point.rms, 0) / set.length;
    };
    const fadeIn = at(1.1, 1.3), body = at(1.65, 2.35), fadeOut = at(2.75, 2.94);
    assert.ok(Math.abs(body - source * .5) < .005, 'cue × Master: ' + body);
    for (const rms of [fadeIn, fadeOut]) {
      assert.ok(rms > .001 && rms < body * .85, 'fades attenuate output: ' + rms);
    }
    await slider('masterVolumeSlider', 0);
    await page.waitForFunction(() => window.outputRms() === 0);
    assert.equal(await page.evaluate(() => window.media[1].paused), false, 'Master zero mutes settings without stopping');
    await page.uncheck('#cueLoopInput');
    await page.waitForFunction(() => window.media[1].paused);
    assert.ok(Math.abs(await page.evaluate(() => window.media[1].currentTime) - 3) < .03, 'stops at unsaved End');
    await settings.press('Space');
    await page.waitForFunction(() => !window.media[1].paused);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#cueEditDialog', { state: 'hidden' });
    assert.ok(await edit.evaluate(el => el === document.activeElement), 'focus returns to the editing cue after pausing the main player');
    assert.equal(await page.evaluate(() => window.media[1].paused && !window.media[1].src), true);
    assert.ok(Math.abs(await page.evaluate(() => window.media[0].currentTime) - pausedAt) < .005, 'main position unchanged');
    assert.equal(await page.evaluate(() => window.media[0].paused), true, 'main does not auto-resume');
    await edit.evaluate(async button => {
      button.click();
      document.querySelector('#cueShortcutInput').focus();
      await new Promise(requestAnimationFrame);
    });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'cueShortcutInput', 'opening focus must not steal a newer edit');
    assert.equal(await page.inputValue('#cueStartInput'), '0:00.000');
    assert.equal(await page.inputValue('#cueEndInput'), '');
    assert.equal(await page.inputValue('#cueVolumeInput'), '100');
    assert.equal(await page.isChecked('#cueLoopInput'), false);
    assert.deepEqual(failures, []);
    console.log(file, locale, width, { source, fadeIn, body, fadeOut, loopStart: readings.loopStart });
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await check(browser, 'index.html', 'ja', 320);
    await check(browser, 'index.self-extract.html', 'en', 1360);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
