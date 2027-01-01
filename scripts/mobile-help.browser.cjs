'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const buildSelector = 'details.build-details';
const { name, version, repository } = require('../app.config.json');
const project = `https://github.com/${repository.owner}/${repository.name}`;
const license = fs.readFileSync(path.join(__dirname, '../LICENSE'), 'utf8').trim().replace(/\r\n/g, '\n');

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'music-cue-pad.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [821, 568], [820, 568], [700, 568], [621, 568], [620, 568], [360, 640], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            assert.equal(await page.locator('[data-i18n="localBadge"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            assert.equal(await page.locator('.local-badge').isVisible(), width > 820, label + ': desktop-only badge');
            if (await page.locator('.local-badge').isVisible()) assert.ok(await page.locator('.local-badge').evaluate(el => {
              const box = el.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el.querySelector('[data-i18n="localBadge"]'));
              return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
                && [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
            }), label + ': badge text fits');
            assert.equal(await page.locator('main').locator(buildSelector).count(), 0, label);
            assert.equal(await page.locator('[data-bk-footer]').isVisible(), width > 820, label + ': informational footer');

            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');
            assert.equal(await page.locator('#heroTitle, #versionBadge').count(), 0, label + ': no duplicate heading or version badge');
            const heading = page.getByRole('heading', { level: 1 });
            assert.equal(await heading.innerText(), 'Music Cue Pad', label);
            assert.ok(await heading.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': full name fits');
            assert.equal(await page.locator('#footerVersion').textContent(), 'v' + version, label);
            assert.equal(await page.locator('#dropZone .drop-title').isVisible(), width > 620, label + ': desktop drop hint');
            assert.ok(await page.locator('#dropZone .drop-cta').isVisible(), label + ': file picker');
            await page.locator('#dropZone:enabled').waitFor();
            await page.locator('#helpButton').focus();
            await page.keyboard.press('Tab');
            assert.equal(await page.evaluate(() => document.activeElement.id), 'dropZone', label + ': picker is a single visible Tab stop');
            if (width <= 620) assert.ok(await page.locator('.header-actions button').evaluateAll(buttons =>
              buttons.every(button => button.offsetWidth >= 44 && button.offsetHeight >= 44)), label + ': mobile header targets');
            const titleSize = await heading.evaluate(el => getComputedStyle(el).fontSize);
            await page.locator('#languageButton').click();
            assert.equal(await heading.evaluate(el => getComputedStyle(el).fontSize), titleSize, label + ': same title size after language change');
            await page.locator('#languageButton').click();

            if (file === 'dist/index.html' && [320, 360, 393].includes(width)) {
              const wav = Buffer.alloc(1644);
              wav.write('RIFF', 0); wav.writeUInt32LE(1636, 4); wav.write('WAVEfmt ', 8);
              wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
              wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
              wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
              wav.write('data', 36); wav.writeUInt32LE(1600, 40);
              const drop = page.locator('#dropZone');
              const initialHeight = await drop.evaluate(el => el.getBoundingClientRect().height);
              await page.locator('#audioInput').setInputFiles({ name: 'first.wav', mimeType: 'audio/wav', buffer: wav });
              await page.locator('#cueGrid .cue-card').first().waitFor();
              await page.waitForFunction(() => document.querySelector('#dropZone')?.classList.contains('is-compact'));
              const compactHeight = await drop.evaluate(el => el.getBoundingClientRect().height);
              assert.ok(compactHeight < initialHeight && compactHeight <= 95, label + ': compact import target');
              assert.equal(await drop.isEnabled(), true, label + ': compact target enabled');
              assert.ok(await drop.locator('.drop-title').isVisible(), label + ': compact track count visible');

              assert.ok(await page.locator('.master-volume').evaluate(el => {
                const outer = el.getBoundingClientRect();
                const labelBox = el.querySelector('label').getBoundingClientRect();
                const slider = el.querySelector('input').getBoundingClientRect();
                const value = el.querySelector('output').getBoundingClientRect();
                return outer.left >= 0 && outer.right <= innerWidth + 1 &&
                  slider.width >= 120 && slider.left >= outer.left && slider.right <= outer.right + 1 &&
                  labelBox.right + 8 <= value.left && value.right <= outer.right + 1;
              }), label + ': Master volume fits');

              await page.locator('.cue-card .cue-tools .cue-tool-button').nth(1).click();
              const editor = page.locator('#cueEditDialog');
              await editor.waitFor({ state: 'visible' });
              const bounds = await editor.boundingBox();
              assert.ok(bounds && Math.abs(bounds.x - (width - bounds.width) / 2) <= 1.5, label + ': editor centered');
              assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1, label + ': editor within viewport');
              await page.locator('#closeCueEditButton').click();

              const deleteButton = page.locator('.cue-card .cue-tool-button.danger').first();
              assert.equal(await deleteButton.evaluate(el => getComputedStyle(el).color), 'rgb(179, 38, 30)', label + ': red trash button');
              await deleteButton.click();
              assert.equal(await page.locator('#appConfirmDialog').isVisible(), true, label + ': delete confirmation');
              await page.locator('#appConfirmCancel').click();
              assert.equal(await page.locator('#cueGrid .cue-card').count(), 1, label + ': delete canceled');
              await deleteButton.click();
              await page.locator('#appConfirmOk').click();
              assert.equal(await page.locator('#cueGrid .cue-card').count(), 0, label + ': delete confirmed');
              await page.locator('#appToastAction').click();
              assert.equal(await page.locator('#cueGrid .cue-card').count(), 1, label + ': deletion Undo');

              await drop.evaluate((el, bytes) => {
                const transfer = new DataTransfer();
                transfer.items.add(new File([Uint8Array.from(bytes)], 'dropped.wav', { type: 'audio/wav' }));
                el.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer }));
                el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
              }, [...wav]);
              await page.waitForFunction(() => document.querySelectorAll('#cueGrid .cue-card').length === 2);
              assert.equal(await drop.isEnabled(), true, label + ': drag-drop works after compacting');
              await page.screenshot({ path: path.join(results, 'cues-' + language + '-' + width + '.png') });
            }


            await page.locator('#helpButton').click();
            const body = page.locator('#helpDialog .dialog-body');
            assert.ok(await body.evaluate(el => el.lastElementChild.matches('details.build-details')), label);
            assert.equal(await page.locator(buildSelector).count(), 1, label);
            assert.equal(await page.locator(buildSelector).isVisible(), true, label);
            assert.equal(await body.locator('.drop-hint').isVisible(), width > 620, label + ': device-specific Help');
            for (const id of ['buildVersion', 'builtAt', 'appLicenseText']) assert.equal(await page.locator('#' + id).count(), 1, label);

            {
              const summary = page.locator(buildSelector + ' > summary');
              await summary.focus();
              await page.keyboard.press('Enter');
              assert.equal(await page.locator(buildSelector).getAttribute('open'), '', label);
              assert.equal(await page.locator('#buildVersion').textContent(), version, label);
              assert.match(await page.locator('#builtAt').textContent(), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/, label);
            }
            await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalItem = body.locator('.license-details > summary');
            await finalItem.scrollIntoViewIfNeeded();
            const finalBox = await finalItem.boundingBox(), bodyBox = await body.boundingBox();
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            const headerBox = await page.locator('#helpDialog .dialog-header').boundingBox();
            assert.ok(headerBox && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            await finalItem.focus();
            await page.keyboard.press('Enter');
            assert.ok(await body.locator('#appLicenseText').isVisible(), label + ': license expands without dismissing Help');
            assert.equal(await body.locator('#appLicenseText').textContent(), license, label + ': original license');
            const info = await body.locator('[data-bk-info]').evaluate(el => ({ ...el.dataset }));
            const variant = file.endsWith('.self-extract.html') ? 'self-extract' : 'readable';
            assert.equal(info.variant, variant, label + ': distribution variant');
            const source = info.revision ? project + '/tree/' + info.revision : project;
            assert.equal(await body.locator('[data-bk-source]').getAttribute('href'), source, label + ': source link');
            assert.equal(await body.locator('[data-bk-source]').textContent(), source, label + ': offline source address');
            assert.ok(await body.evaluate(el => {
              el.scrollTop = el.scrollHeight;
              const range = document.createRange();
              el.querySelector('#appLicenseText').scrollIntoView({block:'end'});
              range.selectNodeContents(el.querySelector('#appLicenseText'));
              // The license can be taller than the panel. Its last line must still be reachable.
              const lastLine = Array.from(range.getClientRects()).at(-1);
              const box = el.getBoundingClientRect();
              return lastLine && lastLine.top >= box.top - 1 && lastLine.bottom <= box.bottom + 1
                && el.scrollWidth <= el.clientWidth + 1;
            }), label + ': final license line reachable');
            if (width === 393) {
              // Exercise the offline fallback even on systems that allow clipboard writes.
              await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
              await body.locator('[data-bk-copy]').press('Enter');
              const selection = body.locator('[data-bk-select]');
              await selection.waitFor({ state: 'visible' });
              assert.equal(await selection.inputValue(), [name, 'v' + version, info.built, variant, info.revision].filter(Boolean).join(' / '), label + ': public version info');
            }
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, Math.floor(height / 2));
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            await page.locator('#helpButton').click();
            await page.locator('#closeHelpButton').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, Math.floor(height / 2));
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            if (file === 'dist/index.html' && language === 'en' && [621, 700, 820, 821, 1360].includes(width)) {
              // A tiny synthetic silent WAV enables the real Live Mode control, without playback or permissions.
              const wav = Buffer.alloc(1644);
              wav.write('RIFF', 0); wav.writeUInt32LE(1636, 4); wav.write('WAVEfmt ', 8);
              wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
              wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
              wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(1600, 40);
              await page.locator('#audioInput').setInputFiles({name:'layout-silence.wav',mimeType:'audio/wav',buffer:wav});
              await page.locator('#enterLiveModeButton:not([disabled])').waitFor();
              await page.waitForFunction(selector => {
                // Scroll after each layout update, including the new player's measured bottom padding.
                window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
                const last = document.querySelector(selector).getBoundingClientRect();
                return last.height > 0 && last.bottom <= document.querySelector('#playerBar').getBoundingClientRect().top && last.top >= document.querySelector('header').getBoundingClientRect().bottom;
              }, width > 820 ? 'footer a' : '#playerExportEstimate', { timeout: 3000 });
            }
            if (file === 'dist/index.html' && language === 'en' && width === 1360) {
              await page.locator('#enterLiveModeButton').click();
              assert.ok(await page.locator('body').evaluate(el => el.classList.contains('live-mode')), label);
              assert.equal(await page.locator(buildSelector).evaluate(el => getComputedStyle(el).display), 'none', label + ': Live Mode build hiding preserved');
              assert.equal(await page.locator('#helpButton').isVisible(), false, label + ': existing Live Mode header hiding');
              await page.locator('#exitLiveModeButton').focus();
              await page.keyboard.down('Enter');
              await page.waitForFunction(() => !document.body.classList.contains('live-mode'));
              await page.keyboard.up('Enter');
              await page.locator('#helpButton').click();
              assert.equal(await page.locator(buildSelector).isVisible(), true, label + ': build returns after hold-to-exit');
              await page.locator('#closeHelpButton').click();
            }
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
