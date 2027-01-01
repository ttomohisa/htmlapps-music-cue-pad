const fs = require('node:fs');
const { isDeepStrictEqual } = require('node:util');

function releaseContent(html) {
  const data = {};
  // Git/platform line endings are immaterial; all other HTML/CSS/JS text stays exact.
  let runtime = html.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (const name of ['APP_CONFIG', 'BUILD_MANIFEST', 'assetBundle']) {
    const pattern = new RegExp('^([ \\t]*const ' + name + ' = )([\\s\\S]*?);(?=\\n|$)', 'gm');
    let count = 0;
    runtime = runtime.replace(pattern, (_, declaration, json) => {
      count += 1;
      // JSON equivalence must not conceal an unsafe inline-script terminator.
      if (/[<>&]/.test(json)) throw new Error(`${name} contains unescaped HTML characters`);
      data[name] = JSON.parse(json);
      return declaration + '__VERIFIED_BUILD_JSON__;';
    });
    if (count !== 1) throw new Error(`Expected exactly one generated ${name} declaration`);
  }
  // The tracked file is committed after its source, so the two builds can
  // identify different commits. Validate each About panel before comparing.
  const timestamp = data.BUILD_MANIFEST.generatedAtUtc;
  if (typeof timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(timestamp) || Number.isNaN(Date.parse(timestamp))) {
    throw new Error('BUILD_MANIFEST has no valid UTC build timestamp');
  }
  const info = runtime.match(/ data-built="([^"]*)" data-revision="([^"]*)"/);
  const built = timestamp.slice(0, 16).replace('T', ' ') + ' UTC';
  if (!info || info[1] !== built) throw new Error('About build time does not match BUILD_MANIFEST');
  const revision = info[2];
  if (revision && !/^[a-f0-9]{40}$/.test(revision)) throw new Error('Invalid source revision');
  const { owner, name } = data.APP_CONFIG.repository;
  const project = 'https://github.com/' + owner + '/' + name;
  const source = revision ? project + '/tree/' + revision : project;
  const link = runtime.match(/<a data-bk-source href="([^"]*)"[^>]*>([^<]*)<\/a>/);
  if (!link || link[1] !== source || link[2] !== source) throw new Error('About source link does not match the revision');
  delete data.BUILD_MANIFEST.generatedAtUtc;
  runtime = runtime.replace(info[0], ' data-built="" data-revision=""')
    .replace(link[0], link[0].replaceAll(source, project));
  return { runtime, data, revision };
}

try {
  const [expectedPath, releasePath] = process.argv.slice(2);
  if (!expectedPath || !releasePath) throw new Error('Usage: node scripts/check-release-parity.cjs <fresh HTML> <tracked release>');
  const expected = releaseContent(fs.readFileSync(expectedPath, 'utf8'));
  const actual = releaseContent(fs.readFileSync(releasePath, 'utf8'));
  if (expected.revision && !actual.revision) throw new Error('Missing source revision in the tracked release');
  if (actual.runtime !== expected.runtime || !isDeepStrictEqual(actual.data, expected.data)) {
    throw new Error('HTML, runtime, config, or embedded asset content differs from a fresh build');
  }
  console.log('[OK] Tracked release matches a fresh build (excluding verified build metadata and JSON formatting).');
} catch (error) {
  console.error(`Tracked release is stale: ${error.message}. Run build-standalone.ps1 and commit music-cue-pad.html.`);
  process.exitCode = 1;
}
