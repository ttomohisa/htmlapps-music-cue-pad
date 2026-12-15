const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(process.env.MUSIC_CUE_SOURCE || 'src/index.template.html', 'utf8');
function fn(name) {
  const start = source.search(new RegExp('^      (?:async )?function ' + name + '\\(', 'm'));
  assert.notEqual(start, -1, `runtime function ${name} exists`);
  const lineEnd = source.indexOf('\n', start);
  return source.slice(start, source.slice(start, lineEnd).trimEnd().endsWith('}') ? lineEnd : source.indexOf('\n      }', lineEnd) + 8);
}
function deferred() { let resolve, reject; const promise = new Promise((a,b) => {resolve=a;reject=b;}); return {promise,resolve,reject}; }
class AudioStub {
  constructor() { this.listeners = new Map(); this.src=''; this.currentTime=0; this.readyState=1; this.paused=true; this.ended=false; this.plays=[]; this.pending=[]; this.volume=1; }
  addEventListener(k, fn) { if(!this.listeners.has(k))this.listeners.set(k,new Set());this.listeners.get(k).add(fn); }
  removeEventListener(k, fn) { this.listeners.get(k)?.delete(fn); }
  fire(k) { for(const fn of [...(this.listeners.get(k)||[])])fn(); }
  load() {} removeAttribute() { this.src=''; }
  play() { this.paused=false;this.plays.push(this.src);this.fire('play'); return this.pending.shift()?.promise || Promise.resolve(); }
  pause() {this.paused=true;this.fire('pause');}
}
function element() { return {hidden:false,disabled:false,textContent:'',value:0,attrs:{},children:[],dataset:{},classList:{toggle(){},remove(){}},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k]},querySelector(){return null},querySelectorAll(){return []}}; }
function fixture(count=3) {
 const audio=new AudioStub(), elements=new Map(), frames=new Map(); let frameId=0;
 const state={cues:Array.from({length:count},(_,i)=>({id:`c${i}`,assetId:`a${i}`,name:`Cue ${i+1}`,order:i,startTime:2,endTime:8,volume:.6,fadeIn:1,fadeOut:1,loop:false})),assets:new Map(),activeCueId:null,playback:'idle',masterVolume:1};
 state.cues.forEach(c=>state.assets.set(c.assetId,{id:c.assetId,status:'ready',duration:10,url:`blob:${c.assetId}`}));
 const $=key=>{if(!elements.has(key))elements.set(key,element());return elements.get(key)};
 const context={editPreview:null,previewGainNode:null,previewPosition:0,updatePreviewUi(){},persistenceGeneration:0,state,primaryAudio:audio,editPreviewAudio:new AudioStub(),playbackGeneration:0,playbackRequested:false,playbackAbortController:null,playbackBoundaryFrame:0,AbortController,DOMException,Number,Math,Map,Set,Promise,CSS:{escape:x=>x},document:{body:element(),querySelectorAll:()=>[]},$,cueGrid:element(),playerBar:$('#playerBar'),pauseResumeButton:$('#pauseResumeButton'),timelineSlider:$('#timelineSlider'),nextCueButton:$('#nextCueButton'),cancelManualFade(){},ensureAudioGraph:async()=>{},applyAutomaticGain(){},renderLiveModeUi(){},updatePlayerClearance(){},translate:(k,v={})=>k+(v.name?':'+v.name:''),formatCueClock:String,isEndingSoon:()=>false,updateCueCount(){},enqueuePersistence(){},putAllCueMetadata(){},deleteCueRecord(){},scheduleOrphanCleanup(){},makeId:()=>`copy${state.cues.length}`,showToast:(text,options)=>context.toast={text,options},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},cancelAnimationFrame:id=>frames.delete(id)};
 vm.createContext(context);
 const names=['cueForId','activeCue','activeAsset','cueStartTime','cueEndTime','cueDuration','cueIndex','reindexCues','nextCue','renderNextCue','playNextCue','invalidatePlayback','isCurrentPlayback','clearPlaybackSelection','stopEditPreview','applyEditPreviewGain','waitForMetadata','stopBoundaryMonitor','monitorPlaybackBoundary','preparePrimaryCue','handleCuePress','resumePlayback','pausePlayback','stopPlayback','duplicateCue','deleteCue','moveCue','reorderCue','renderPlayer'];
 vm.runInContext(names.map(fn).join('\n'),context);
 context.renderCues=()=>context.renderPlayer();
 const events=source.slice(source.indexOf("      primaryAudio.addEventListener('play'"),source.indexOf("\n\n\n      cueGrid.addEventListener('keydown'"));
 vm.runInContext(events,context);
 return Object.assign(context,{audio,elements,frames,flush:async()=>{for(let i=0;i<8;i++)await Promise.resolve();}});
}
for(const count of [0,1,3])test(`next is manual, ordered, and never wraps (${count} cues)`,async()=>{
 const h=fixture(count);h.renderPlayer();assert.equal(h.audio.plays.length,0);assert.equal(h.nextCue()?.id,count?'c0':undefined);
 for(let i=0;i<count;i++){await h.playNextCue();assert.equal(h.state.activeCueId,`c${i}`);assert.equal(h.audio.currentTime,2);}
 assert.equal(h.nextCue(),null);assert.equal(h.$('#nextCueButton').disabled,true);const n=h.audio.plays.length;await h.playNextCue();assert.equal(h.audio.plays.length,n);
});
for(const status of ['paused','stopped','ended','playing'])test(`next advances from ${status} including looping cues`,async()=>{
 const h=fixture();await h.playNextCue();h.state.playback=status;h.state.cues[0].loop=true;await h.playNextCue();assert.equal(h.state.activeCueId,'c1');assert.equal(h.audio.src,'blob:a1');
});
for(const status of ['loading','error'])test(`next explains ${status}, does not skip or interrupt`,async()=>{
 const h=fixture();await h.playNextCue();h.state.assets.get('a1').status=status;h.renderPlayer();assert.equal(h.$('#nextCueButton').disabled,true);assert.match(h.$('#nextCueName').textContent,/Cue 2/);await h.playNextCue();assert.equal(h.state.activeCueId,'c0');assert.equal(h.audio.plays.length,1);
});
test('duplicate, reorder, delete and Undo recompute from cue identity',async()=>{
 const h=fixture();await h.playNextCue();h.duplicateCue('c0');assert.match(h.nextCue().id,/copy/);h.reorderCue('c2','c0',true);assert.equal(h.nextCue().id,'c2');h.deleteCue('c2');assert.match(h.nextCue().id,/copy/);h.deleteCue('c0');assert.equal(h.state.activeCueId,null);assert.match(h.nextCue().id,/copy/);h.toast.options.onAction();assert.equal(h.state.activeCueId,'c0');assert.equal(h.state.playback,'stopped');assert.equal(h.audio.paused,true);
});
test('rapid next selects sequential cues before asynchronous audio graph resumes',async()=>{
 const h=fixture(), d=deferred();h.ensureAudioGraph=()=>d.promise;const a=h.playNextCue(),b=h.playNextCue();assert.equal(h.state.activeCueId,'c1');d.resolve();await Promise.all([a,b]);assert.deepEqual(h.audio.plays,['blob:a1']);
});
test('Stop cancels next awaiting audio graph and keeps its cursor',async()=>{
 const h=fixture(),d=deferred();h.ensureAudioGraph=()=>d.promise;const p=h.playNextCue();h.stopPlayback();d.resolve();await p;assert.equal(h.audio.plays.length,0);assert.equal(h.state.playback,'stopped');assert.equal(h.nextCue().id,'c1');
});
test('metadata from superseded selection cannot seek or play old audio',async()=>{
 const h=fixture();h.audio.readyState=0;const a=h.playNextCue();await h.flush();const b=h.handleCuePress('c2');await h.flush();h.audio.readyState=1;h.audio.fire('loadedmetadata');await Promise.all([a,b]);assert.deepEqual(h.audio.plays,['blob:a2']);assert.equal(h.state.activeCueId,'c2');
});
test('Stop cancels metadata wait and removes listeners',async()=>{
 const h=fixture();h.audio.readyState=0;const p=h.playNextCue();await h.flush();h.stopPlayback();await p;assert.equal(h.audio.listeners.get('loadedmetadata').size,0);h.audio.fire('loadedmetadata');assert.equal(h.audio.plays.length,0);
});
test('late play completion after Stop cannot restart or change state',async()=>{
 const h=fixture(),d=deferred();h.audio.pending.push(d);const p=h.playNextCue();await h.flush();h.stopPlayback();d.resolve();await p;assert.equal(h.state.playback,'stopped');assert.equal(h.audio.paused,true);assert.equal(h.frames.size,0);
});
test('old play rejection cannot overwrite a directly selected cue',async()=>{
 const h=fixture(),d=deferred();h.audio.pending.push(d);const p=h.playNextCue();await h.flush();await h.handleCuePress('c2');d.reject(new Error('old'));await p;assert.equal(h.state.activeCueId,'c2');assert.equal(h.state.playback,'playing');assert.equal(h.toast,undefined);
});
test('natural finish never advances; loop repeats only its cue',async()=>{
 const h=fixture();await h.playNextCue();h.audio.ended=true;h.audio.fire('ended');await h.flush();assert.equal(h.state.activeCueId,'c0');assert.equal(h.state.playback,'ended');assert.equal(h.audio.plays.length,1);h.state.cues[0].loop=true;await h.handleCuePress('c0');h.audio.fire('ended');await h.flush();assert.equal(h.state.activeCueId,'c0');assert.equal(h.audio.src,'blob:a0');
});
test('N is still a cue key and next is a keyboard-focusable native button',()=>{
 assert.match(source,/const RESERVED_SHORTCUTS = new Set\(\['R', 'F'\]\)/);assert.match(source,/<button[^>]+id="nextCueButton"[^>]+type="button"/);assert.doesNotMatch(source,/aria-keyshortcuts="N"/);
});
module.exports={fn,AudioStub,element,deferred};

test('Undo of the deleted selection cancels playback started in the meantime',async()=>{
 const h=fixture();await h.playNextCue();h.deleteCue('c0');const undo=h.toast.options.onAction;await h.playNextCue();assert.equal(h.audio.paused,false);undo();assert.equal(h.state.activeCueId,'c0');assert.equal(h.state.playback,'stopped');assert.equal(h.audio.paused,true);
});
test('deleting pending selection prevents metadata from reviving it',async()=>{
 const h=fixture();h.audio.readyState=0;const p=h.playNextCue();await h.flush();h.deleteCue('c0');await p;h.audio.fire('loadedmetadata');assert.equal(h.audio.plays.length,0);assert.equal(h.state.activeCueId,null);assert.equal(h.nextCue().id,'c1');
});
test('custom cue end stops without advancing and Stop holds selected start',async()=>{
 const h=fixture();await h.playNextCue();h.audio.currentTime=8;const tick=[...h.frames.values()].at(-1);tick();assert.equal(h.state.playback,'ended');assert.equal(h.audio.currentTime,8);assert.equal(h.state.activeCueId,'c0');h.stopPlayback();assert.equal(h.audio.currentTime,2);assert.equal(h.nextCue().id,'c1');
});
test('board replacement cancels pending audio and resets Next to imported first',async()=>{
 const h=fixture(),d=deferred();h.ensureAudioGraph=()=>d.promise;const p=h.playNextCue();
 Object.assign(h,{closeCueEditor(){},blobUrls:new Set(),URL:{revokeObjectURL(){},createObjectURL:()=> 'blob:imported'},boardNameInput:{},syncPlayerFilenameFromBoard(){},setMasterVolume(){},refreshImportStatus(){},renderStorageStatus(){},refreshStorageEstimate(){}});h.state.persistence={supported:false};
 vm.runInContext(fn('applyImportedSnapshot'),h);h.applyImportedSnapshot({assets:new Map([['new',{id:'new',status:'ready',duration:10}]]),cues:[{id:'new',assetId:'new',name:'Imported',startTime:1,endTime:5}],boardName:'Imported',masterVolume:1});d.resolve();await p;
 assert.equal(h.state.activeCueId,null);assert.equal(h.nextCue().name,'Imported');assert.equal(h.audio.plays.length,0);
});
test('actual automatic volume and fade shape stay within cue bounds',()=>{
 const h=fixture();vm.runInContext(fn('cueVolume')+'\n'+fn('fadeFactor'),h);const c=h.state.cues[0],a=h.state.assets.get(c.assetId);
 assert.equal(h.cueVolume(c),.6);assert.equal(h.fadeFactor(c,a,2),0);assert.equal(h.fadeFactor(c,a,2.5),.5);assert.equal(h.fadeFactor(c,a,4),1);assert.equal(h.fadeFactor(c,a,7.5),.5);assert.equal(h.fadeFactor(c,a,8),0);
});
test('generated readable and self-extract JavaScript parse and have no new runtime dependencies',()=>{
 for(const file of ['dist/index.html','dist/index.self-extract.html']){
  if(!fs.existsSync(file))throw new Error('Run scripts/check-repository.ps1 to build both artifacts before tests');
  const html=fs.readFileSync(file,'utf8');assert.match(html,/connect-src 'none'/);
  for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!/type=["'](?!text\/javascript|application\/javascript|module)/.test(m[1]))new vm.Script(m[2],{filename:file});
 }
 assert.deepEqual(JSON.parse(fs.readFileSync('dependencies.json','utf8')).dependencies,[]);
});

test('browser or OS media pause updates UI and selected cue can resume',async()=>{
 const h=fixture();await h.playNextCue();h.audio.pause();assert.equal(h.state.playback,'paused');assert.equal(h.$('#pauseResumeLabel').textContent,'resume');await h.handleCuePress('c0');assert.equal(h.state.playback,'playing');assert.equal(h.audio.paused,false);
});

test('natural end during manual fade stops a looping cue instead of restarting',async()=>{const h=fixture();await h.playNextCue();h.state.cues[0].loop=true;h.state.playback='fading';h.audio.ended=true;h.audio.fire('ended');await h.flush();assert.equal(h.state.playback,'stopped');assert.equal(h.audio.paused,true);assert.equal(h.audio.plays.length,1);});

for(const loop of [false,true])test(`natural end pause-before-ended event ordering (loop=${loop})`,async()=>{const h=fixture();await h.playNextCue();h.state.cues[0].loop=loop;h.audio.ended=true;h.audio.paused=true;h.audio.fire('pause');h.audio.fire('ended');await h.flush();assert.equal(h.state.playback,loop?'playing':'ended');assert.equal(h.audio.plays.length,loop?2:1);});

test('pressing a playing cue pauses it; pressing the same cue again resumes at the saved position', async () => {
  const h = fixture();
  await h.handleCuePress('c0');
  assert.equal(h.state.playback, 'playing');
  h.audio.currentTime = 4.25;
  const before = h.audio.plays.length;
  await h.handleCuePress('c0');
  assert.equal(h.state.playback, 'paused');
  assert.equal(h.audio.paused, true);
  assert.equal(h.audio.currentTime, 4.25);
  assert.equal(h.audio.plays.length, before);
  await h.handleCuePress('c0');
  assert.equal(h.state.playback, 'playing');
  assert.equal(h.audio.currentTime, 4.25);
  assert.equal(h.audio.plays.length, before + 1);
});

test('pressing a cue a second time while play() is pending cancels that play', async () => {
  const h = fixture(), deferredPlay = deferred();
  h.audio.pending.push(deferredPlay);
  const pending = h.handleCuePress('c0');
  await h.flush();
  assert.equal(h.state.activeCueId, 'c0');
  await h.handleCuePress('c0');
  assert.equal(h.state.playback, 'paused');
  deferredPlay.resolve();
  await pending;
  assert.equal(h.audio.paused, true);
  assert.equal(h.state.playback, 'paused');
  assert.equal(h.frames.size, 0);
});

test('playing cue uses pause icon while paused and stopped cues use play', async () => {
  const h=fixture();
  vm.runInContext(fn('cueIconMarkup') + '\n' + fn('statusForCue'),h);
  await h.handleCuePress('c0');
  assert.equal(h.statusForCue(h.state.cues[0]).icon, 'playing');
  assert.match(h.cueIconMarkup(h.statusForCue(h.state.cues[0]).icon), /<rect/);
  await h.handleCuePress('c0');
  assert.equal(h.statusForCue(h.state.cues[0]).icon, 'play');
  assert.match(h.cueIconMarkup('play'), /<path/);
});


test('transport button pauses a pending audio.play intent instead of starting it again', async () => {
  const h = fixture(), pendingPlay = deferred();
  h.audio.pending.push(pendingPlay);
  const pending = h.handleCuePress('c0');
  await h.flush();
  assert.equal(h.playbackRequested, true);
  assert.equal(h.state.playback, 'stopped', 'audio.play is still awaiting a promise');
  assert.equal(h.$('#pauseResumeLabel').textContent, 'pause', 'transport advertises Pause during pending intent');
  const match = source.match(/pauseResumeButton\.addEventListener\('click', \(\) => \{([\s\S]*?)\n      \}\);/);
  assert.ok(match, 'transport click handler exists');
  vm.runInContext('function clickTransport() {' + match[1] + '\n}', h);
  h.clickTransport();
  assert.equal(h.state.playback, 'paused');
  assert.equal(h.audio.paused, true);
  assert.equal(h.$('#pauseResumeLabel').textContent, 'resume');
  assert.equal(h.audio.plays.length, 1, 'no second play() call');
  pendingPlay.resolve();
  await pending;
  assert.equal(h.state.playback, 'paused', 'late play() completion cannot resume');
});

test('focused native cue buttons keep native Space activation', () => {
  const globalHandler = source.slice(
    source.lastIndexOf("      document.addEventListener('keydown', event => {"),
    source.indexOf("\n      window.addEventListener('pagehide'")
  );
  assert.ok(globalHandler.includes("event.target.closest('button, input"), 'native button keypress is excluded from global Space toggle');
  assert.ok(!globalHandler.includes("button:not(.cue-play)"), 'cue buttons must not be special-cased as non-native buttons');
});


function attachPreview(h) {
  const cue = h.state.cues[1], asset = h.state.assets.get(cue.assetId);
  const values = { cue, asset, rangeValid: true, start: 3, end: 5, volume: .5, fadeIn: .5, fadeOut: .5, loop: false };
  const preview = h.editPreviewAudio;
  h.state.editingCueId = cue.id;
  preview.src = asset.url;
  const button = () => ({ addEventListener(key, listener) { this[key] = listener; } });
  Object.assign(h, {
    values, preview, cueEditDialog: { open: true }, previewPlayButton: button(), previewSettingsButton: button(),
    previewRange: {}, cueEditValidation: {}, previewPosition: .75, previewGainNode: null, masterGainNode: null,
    cueEditValues: () => values, updatePreviewUi() {}, masterVolumeSlider: {}, formatPreciseTime: String,
  });
  const names = ['cueVolume', 'fadeFactor', 'setMasterVolume', 'editPreviewCue', 'isCurrentPreview', 'syncEditPreview',
    'startEditPreview', 'playPreviewPass', 'checkEditPreview', 'failEditPreview', 'setPreviewPosition'];
  vm.runInContext(names.map(fn).join('\n'), h);
  const start = source.indexOf("      previewPlayButton.addEventListener('click'");
  const end = source.indexOf("\n      previewRange.addEventListener", start);
  assert.ok(start >= 0 && end > start, 'preview controls exist');
  vm.runInContext(source.slice(start, end), h);
  const media = source.indexOf("      editPreviewAudio.addEventListener('timeupdate'");
  const afterMedia = source.indexOf("\n      $('#saveCueEditButton')", media);
  assert.ok(media >= 0 && afterMedia > media, 'preview media events exist');
  vm.runInContext(source.slice(media, afterMedia), h);
  return h;
}

for (const status of ['stopped', 'paused', 'ended']) {
  test('both previews cancel pending main play from ' + status + ' without seeking or resuming it', async () => {
    for (const button of ['previewPlayButton', 'previewSettingsButton']) {
      const h = attachPreview(fixture()), pendingPlay = deferred();
      h.state.activeCueId = 'c0';
      h.state.playback = status;
      h.audio.currentTime = 4.125;
      h.audio.pending.push(pendingPlay);
      const pending = h.handleCuePress('c0');
      await h.flush();
      assert.equal(h.playbackRequested, true);
      const position = h.audio.currentTime;
      await h[button].click();
      assert.equal(h.state.playback, 'paused');
      assert.equal(h.audio.paused, true);
      assert.equal(h.preview.plays.length, 1);
      pendingPlay.resolve();
      await pending;
      h.stopEditPreview();
      assert.equal(h.state.playback, 'paused');
      assert.equal(h.audio.paused, true);
      assert.equal(h.audio.currentTime, position);
      assert.equal(h.state.activeCueId, 'c0');
    }
  });
}

test('source preview respects Master alone, including zero, and can seek past a draft End', async () => {
  const h = attachPreview(fixture());
  h.values.rangeValid = false;
  h.state.masterVolume = 0;
  await h.previewPlayButton.click();
  assert.equal(h.preview.currentTime, .75);
  assert.equal(h.preview.muted, true);
  h.setMasterVolume(.4, { persist: false });
  h.setPreviewPosition(6);
  h.preview.fire('timeupdate');
  assert.equal(h.preview.muted, false);
  assert.equal(h.preview.volume, .4);
  assert.equal(h.preview.currentTime, 6);
  await h.previewPlayButton.click();
  assert.equal(h.preview.paused, true);
  await h.previewSettingsButton.click();
  assert.equal(h.preview.plays.length, 1, 'invalid range cannot start settings preview');
});

test('settings preview applies the unsaved range, volume, fades and loop without touching the board', async () => {
  const h = attachPreview(fixture());
  const before = JSON.stringify(h.state.cues);
  h.state.masterVolume = .6;
  await h.previewSettingsButton.click();
  assert.equal(h.preview.currentTime, 3);
  for (const [time, gain] of [[3,0],[3.25,.15],[4,.30],[4.75,.15]]) {
    h.preview.currentTime = time;
    h.preview.fire('timeupdate');
    assert.equal(h.preview.volume, gain);
  }
  h.values.loop = true;
  h.values.volume = .25;
  h.syncEditPreview(h.values);
  h.preview.currentTime = 5;
  h.preview.fire('timeupdate');
  assert.equal(h.preview.currentTime, 3);
  assert.equal(h.preview.volume, 0, 'fresh fade at loop boundary');
  h.preview.currentTime = 4;
  h.preview.fire('timeupdate');
  assert.equal(h.preview.volume, .15);
  h.values.loop = false;
  h.syncEditPreview(h.values);
  h.preview.currentTime = 5;
  h.preview.fire('timeupdate');
  assert.equal(h.preview.paused, true);
  assert.equal(h.editPreview, null);
  assert.equal(h.frames.size, 0);
  assert.equal(JSON.stringify(h.state.cues), before);
  assert.equal(h.state.activeCueId, null);
});

test('natural loop honors pause-before-ended; changing range or seeking stops settings preview', async () => {
  const h = attachPreview(fixture());
  h.values.loop = true;
  h.values.end = null;
  await h.previewSettingsButton.click();
  h.preview.currentTime = 10;
  h.preview.ended = true;
  h.preview.pause();
  h.preview.fire('ended');
  h.preview.ended = false;
  await h.flush();
  assert.equal(h.preview.currentTime, 3);
  assert.equal(h.preview.paused, false);
  assert.equal(h.preview.plays.length, 2);
  h.values.start = 4;
  h.syncEditPreview(h.values);
  assert.equal(h.preview.paused, true);
  await h.previewSettingsButton.click();
  assert.equal(h.preview.currentTime, 4);
  h.setPreviewPosition(1);
  assert.equal(h.preview.paused, true);
  assert.equal(h.preview.currentTime, 1);
  assert.equal(h.frames.size, 0);
});

test('closing or switching previews invalidates delayed graph, metadata, play rejection and stale events', async () => {
  const h = attachPreview(fixture()), graph = deferred(), delayed = deferred();
  h.ensureAudioGraph = () => graph.promise;
  const opening = h.previewSettingsButton.click();
  await h.previewSettingsButton.click();
  graph.resolve(false);
  await opening;
  assert.equal(h.preview.plays.length, 0);
  h.preview.readyState = 0;
  const loading = h.previewPlayButton.click();
  await h.flush();
  h.stopEditPreview({ clearSource: true });
  await loading;
  assert.equal(h.preview.listeners.get('loadedmetadata').size, 0);
  h.preview.readyState = 1;
  h.preview.src = h.values.asset.url;
  h.preview.pending.push(delayed);
  const first = h.previewPlayButton.click();
  await h.flush();
  await h.previewSettingsButton.click();
  delayed.reject(new Error('old play'));
  await first;
  assert.equal(h.preview.currentTime, 3);
  assert.equal(h.preview.paused, false);
  assert.equal(h.cueEditValidation.textContent || '', '');
  await h.handleCuePress('c0');
  assert.equal(h.preview.paused, true, 'main always preempts preview');
  h.preview.paused = false;
  h.preview.fire('play');
  assert.equal(h.preview.paused, true, 'late play cannot revive preview');
  assert.equal(h.audio.paused, false);
});

test('settings preview fails closed instead of playing loudly if native volume is ignored', async () => {
  const h = attachPreview(fixture());
  Object.defineProperty(h.preview, 'volume', { get: () => 1, set() {} });
  h.state.masterVolume = .3;
  await h.previewSettingsButton.click();
  assert.equal(h.preview.muted, true);
  assert.equal(h.preview.paused, true);
  assert.equal(h.preview.plays.length, 0);
  assert.equal(h.cueEditValidation.textContent, 'playbackFailed');
});

for (const status of ['paused', 'ended']) {
  test('pending play from ' + status + ' offers Pause and a quick second press cancels rather than replaying', async () => {
    for (const action of ['transport', 'cue']) {
      const h = fixture(), delayed = deferred();
      h.state.activeCueId = 'c0';
      h.state.playback = status;
      h.audio.currentTime = status === 'paused' ? 4.25 : 8;
      h.audio.pending.push(delayed);
      const match = source.match(/pauseResumeButton\.addEventListener\('click', \(\) => \{([\s\S]*?)\n      \}\);/);
      vm.runInContext(fn('statusForCue') + '\nfunction clickTransport() {' + match[1] + '\n}', h);
      const first = h.handleCuePress('c0');
      await h.flush();
      assert.equal(h.$('#pauseResumeLabel').textContent, 'pause');
      assert.equal(h.statusForCue(h.state.cues[0]).icon, 'playing');
      assert.equal(h.audio.currentTime, status === 'paused' ? 4.25 : 2);
      if (action === 'transport') h.clickTransport();
      else await h.handleCuePress('c0');
      delayed.resolve();
      await first;
      assert.equal(h.audio.plays.length, 1);
      assert.equal(h.audio.paused, true);
      assert.equal(h.state.playback, 'paused');
      assert.equal(h.nextCue().id, 'c1');
      assert.equal(h.audio.currentTime, status === 'paused' ? 4.25 : 2);
    }
  });
}
