# Changelog

## Unreleased

### 日本語

- 曲の編集画面を開いたあとでも、再生が終わったときに検索で移動したボタンのフォーカスとスクロール位置を保つようにしました。
- ヘルプの「アプリ情報」で、バージョン、生成日時、ライセンス全文、ソースコードの入手先をオフラインで確認できます。ビルド元のコミットが分かる場合は、そのソースに直接リンクします。
- 「バージョン情報をコピー」ボタンを追加しました。配布形式と取得できたコミット ID を含む公開情報をコピーできます。クリップボードが使えないときは手動でコピーできます。
- パソコンのフッターにバージョンと本体ライセンスを表示します。画面幅が 820px 以下ではフッターと「完全ローカル処理」バッジを隠し、書き出しサイズがプレイヤーに隠れないようにしました。

### English

- Keep focus and scroll position on the cue found in search when playback finishes, even after opening the cue editor.
- View the version, build time, full license and source address offline in Help under **About this app**. The source link goes directly to the build's commit when available.
- Use the new **Copy version info** button to copy public build details, including the distribution variant and available commit ID. When clipboard access is unavailable, select and copy the text manually.
- Show the version and app license in the desktop footer. At widths up to 820px, hide the footer and **Fully local processing** badge and keep the export size visible above the player.

## v1.1.0

### 日本語

- 再生中の曲を変えずに、番号や曲名で再生ボタンを探せるようにしました。再生専用表示でも使えます。
- 「設定どおり試聴」で、保存前に再生区間、音量、フェード、ループを確認できます。「原音を試聴」でもマスター音量が反映されます。
- 再生専用表示で残り時間が出てもボタンの位置がずれないようにしました。端末保存とバックアップの操作を整理し、スマホの再生バーを小さくしました。
- スマホでファイルを選びやすくし、ヘルプの末尾にバージョン、生成日時、MITライセンスをまとめました。編集中にキーボードで操作すると画面が閉じる不具合も修正しました。
- 再開直後の一時停止が効かない場合や、横向きの小さな画面で書き出したHTMLの再生ボタンを押せない場合がある不具合を修正しました。
- 読み込めない音源を容量超過と誤って表示する不具合と、配布ZIP内のリンク切れを修正しました。

### English

- Find a cue by number or name without changing playback or the next cue. Search works in both editing and Playback view.
- Preview the range, volume, fades and loop before saving. Both the source and settings previews respect Master volume.
- Keep buttons in place when a countdown appears in Playback view. Simplify storage and backup controls and make the player more compact on phones.
- Make file selection easier on phones and move the version, UTC build time and MIT license to the end of Help. Keyboard actions in the editor no longer discard unsaved edits.
- Let Pause cancel a pending Resume and keep exported cues reachable on short landscape screens.
- Distinguish unreadable audio from oversized exports and include the files linked from both READMEs in the release ZIP.

## v1.0.3 — 2026-11-12

### Final race-condition and lifecycle audit

- Drain canceled persistence tasks on reset/restore, so "Saving" does not remain stuck and storage actions unlock after a new generation.
- Recheck cue selection and fade tokens after an asynchronous audio-graph resume, preventing a canceled Fade Stop from fading the next track.
- Keep the bottom transport's Pause intent accurate while an audio play is pending; use native Space on focused cue buttons, and prevent cue-edit preview from overlapping pending main playback.
- Preserve Blob audio URLs, WebAudio graph and local persistence connections when the browser puts the page in its back/forward cache; keep full cleanup for a real page exit.
- Add focused race regression tests and a Chromium WAV-backed .bkcue download → board reset → import → playback roundtrip.
- Keep the destructive Reset button disabled while a backup or playback-HTML export is busy, then restore its availability on completion.

- Keep `.bkcue` and playback HTML export buttons in sync with the current cue count so they are re-enabled after a board reset, deleting the final cue, or loading audio again.

- Prevent incomplete .bkcue backups when an audio file is still loading or has failed; snapshot audio and cue settings before export.
- Ignore stale audio imports after reset/restore, preserve duplicates created while audio metadata loads, and exclude deleted cues from late saves.
- Block conflicting board mutations while reset/restore commits, and allow reselecting a canceled or invalid backup.
- Reject audio with invalid or non-finite duration and prevent a late Wake Lock grant from reactivating screen-on mode after cancellation.
- Monitor playback-only HTML cue ends using animation frames when visible, with timeupdate retained for background fallback.

### Mobile UI and cue controls

- Shorten the backup buttons to single-line Save/Load wording while retaining descriptive accessible labels; remove the redundant validation sentence from backup notes.
- Keep the final backup controls and last cue reachable behind the fixed mobile transport (including Live Mode) by allocating padding based on its rendered height.
- Align the playback-only HTML's status badges with the compact main-app cue badges and pin badges to the top when titles wrap.

- Collapse the import panel into a concise added-track count and add action; retain file selection and drag-and-drop, and distinguish loading and error states.
- Toggle the original and exported player cue buttons between play and pause (including pending playback), retaining playback position across pause/resume.
- Keep exported cue cards and remaining-time panels aligned across long/short names and optional shortcuts. Replace the exported header subtitle with a clear local-file explanation, removing the redundant page hero.
- Make the original board's cue cards equal-height in every playback state; anchor edit controls at a shared bottom edge, reserve equal progress space, and prevent active outlines from changing visual card size.

- Tighten the bilingual introduction, keep heading typography stable across languages, and remove redundant visible cue guidance while keeping screen-reader hints.
- Hide the local-processing badge on phones; give Master volume a full-width, two-row control and center mobile edit/confirmation sheets.
- Compact the drop target after the first cue without disabling drag-and-drop or file picking.
- Keep cue edit controls reachable in extremely short mobile viewports by placing the player in document flow outside Playback view.
- Show the delete icon in red and require a localized, dangerous-action confirmation before deletion; keep short-lived Undo.

### Existing mobile Help improvements

- Hide the informational footer at 620px and below; move existing build information to the end of Help without changing functional bottom controls.
- Preserve localized build values, keyboard access, and existing visibility policies; standardize the exact local-processing label.

### Help text updates

- Clarify Japanese and English help by removing internal layout, implementation, and audit commentary while preserving usage guidance and cautions.

## v1.0.2 — 2026-10-11

- Cap and internally scroll the fixed player on narrow, short screens so loaded cues cannot cover Help or place Undo above the viewport; preserve all transport controls and compact Live landscape layout.
- Restore keyboard focus after backup/player export only to the initiating, still-available button when no newer focus or open dialog takes precedence; keep import focus behavior unchanged.
- Keep the background page still while a native modal is open, preserving the existing Help/editor/confirmation layouts and local-processing shield.
- Add bilingual Help guidance and CSS contracts for root/body modal scroll locking, wired into repository and distributed-runtime checks. Native wheel, dismissal, focus and content-reachability checks remain separate.

## v1.0.1 header consistency

- Standardize the language switcher to EN / JA, with localized target-language labels and tooltips; retain localized Help and fully local processing copy.
- Add executable header, repeated-toggle and preference-reload regressions for source and all distributed runtimes.

- Add ArrowUp / ArrowDown reordering on the existing cue handle, with localized guidance, focus retention, and input/editing guards.
- Preserve Delete Undo and its original expiry when a pointer drop or edge key leaves cue order unchanged; skip needless persistence writes.
- Cancel pending pointer reorders with Escape while preserving the existing immediate audio Stop.
- Synchronize the tracked root HTML in default builds, restore the merged manual Next transport there, and check release drift/custom-output isolation.

- Add manual Play next with the next cue name and explicit loading, unavailable, and end-of-board states in the app and exported playback HTML.
- Recompute the next target after board edits while keeping Stop/Finished at the selected cue; preserve N for cue shortcuts.
- Cancel superseded metadata/play continuations so rapid Next, Stop, direct selection, deletion, and Undo cannot revive stale playback.
- Add dependency-free Node regression tests for both runtimes and run them in repository verification.

## v1.0.0 — 2026-09-29

### Stable release
- Promoted Music Cue Pad to the initial stable release after the v0.9.x release-candidate cycle.
- Finalized the app version, bilingual help, release metadata, README files, screenshots, and standalone artifacts.
- Kept Single HTML Player Export as a stable feature, including embedded audio, cue ranges, volume/fades/loop settings, shortcuts, and Master volume.
- Kept `.bkcue` backup/import as the editable-board transfer format with validation before replacement.
- Finalized the supplied Music Cue Pad SVG as the canonical favicon and header icon across the app, self-extract build, and exported playback HTML.
- Finalized the two-handle playback-range control synchronized with precise Start/End time fields.
- Reconfirmed the local-only runtime contract with `connect-src 'none'` and no third-party runtime dependency.

## v0.9.2

- Adopted the supplied Music Cue Pad SVG as the canonical `assets/favicon.svg`, header brand icon, standalone favicon, self-extract favicon, and exported playback-player icon/favicon.
- Added a two-handle playback-range bar to **Check position**, allowing Start and End to be adjusted directly while previewing audio.
- Playback-range handles, precise Start/End text fields, selection duration, and preview position now stay synchronized.
- Prevented Start/End handles from crossing; dragging End to the track edge preserves the “to end” semantic.

## v0.9.1

- Simplified reordering to drag-and-drop only and added visible sequence numbers to playback cards.
- Reworked drag hit-testing to avoid distant targets across grid gaps, with smoother card reflow and touch dragging from the handle.
- Renamed user-facing Live Mode to clearer Playback view / 再生専用表示 wording.
- Reduced mobile clutter by hiding desktop keyboard hints on small screens.

## [0.9.0] - 2026-09-29

### Added
- Playback-only Single HTML Player Export with referenced audio embedded directly into the generated file.
- Editable playback-HTML filename with a separate `.html` suffix, local size estimate, progress, 100 MiB confirmation threshold, and 250 MiB hard limit with `.bkcue` fallback guidance.
- Standalone exported-player support for cue order, Start/End, per-cue volume, Fade In/Out, Loop, trigger keys, Master volume, seek, Pause, Fade Stop, and Stop.
- Custom pointer-based desktop reorder with a visible insertion placeholder, floating held-card preview, and live reflow animation of neighboring cue cards.

### Changed
- Realigned the header CSS/interaction details to the current `htmlapps-template`; header meta now describes this app as `キュー再生・本番モード` / `Cue playback · Live mode`, while the Fully local processing badge remains unchanged.
- Redesigned the cue editor with grouped setting cards, larger refined inputs/selects, stronger focus treatment, and a sticky action footer.
- Renamed the backup area to Export & backup / 持ち出し・バックアップ to distinguish editable `.bkcue` transfer from playback-only HTML handoff.
- v1.0.0 is now reserved for RC fixes and final release regression instead of landing Player Export for the first time.

### Fixed
- Reorder persistence now writes the complete cue order after pointer drag.
- Playback HTML generation avoids literal nested `</script>` sequences in the app source, preserving strict CSP parsing of the main single HTML.

## [0.8.0] - 2026-09-29

### Added
- Board naming persisted alongside existing local settings.
- `.bkcue` backup export as a standard store-only ZIP containing `manifest.json` and referenced audio assets.
- Local CRC32 calculation with visible progress while preparing large backups.
- `.bkcue` import validation for ZIP structure, schema version, audio references, entry CRC values, and cue ranges.
- Destructive replacement confirmation only after the imported backup has passed validation.

### Changed
- Backup imports write the complete replacement snapshot to IndexedDB in one transaction before switching the in-memory board, so validation or storage failure leaves the current board unchanged.
- Internal backup audio paths use asset IDs, preventing collisions when source filenames are identical.
- README files, specification, roadmap, security notes, and offline verification instructions now describe v0.8.0 backup behavior.

## [0.7.0] - 2026-09-27

### Added
- Optional per-cue trigger keys from `0–9` / `A–Z`, persisted with cue metadata.
- Duplicate-key validation that identifies the conflicting cue; `R` and `F` are reserved for global controls.
- Global keyboard controls: `Space` Play/Pause, `R` Restart, `F` Fade Stop, and `Escape` Stop.
- Arrow-key plus Home/End navigation between cue playback buttons.
- `aria-keyshortcuts`, cue `aria-pressed`, and explicit live playback status semantics.

### Changed
- Cue duplication now intentionally clears the shortcut on the new cue to avoid immediate conflicts.
- Cue-grid re-rendering preserves focus on the equivalent playback or management control when possible.
- Keyboard shortcuts are suppressed while typing, while a dialog is open, during IME composition, for modified key combinations, and for key-repeat events.
- Japanese/English keyboard guidance, README files, specification, roadmap, and offline verification checklist now describe v0.7.0 behavior.

## [0.6.0] - 2026-09-27

### Added
- Dedicated Live Mode that hides import, storage, build information, and cue management controls while enlarging playback targets.
- Cue-relative remaining-time display in the fixed player and active Live Mode cue card.
- Explicit final-10-second “Ending soon” state for non-looping cues.
- User-initiated Fullscreen control in Live Mode where supported.
- User-initiated Screen Wake Lock control with visibility reacquisition and release on Live Mode exit where supported.
- Hold-to-exit interaction to reduce accidental returns to edit mode.

### Changed
- Refined smartphone portrait and short-landscape layouts so fixed playback UI does not create horizontal scrolling or obscure the actionable cue area.
- Live Mode intentionally starts disabled after reload; persisted audio/cue data still restores normally.
- Help, README files, specification, and verification checklist now describe Live Mode behavior and browser capability fallbacks.

## [0.5.0] - 2026-09-27

### Added
- IndexedDB persistence for audio Blob assets, cue metadata, board/schema metadata, and Master volume.
- Startup restore before new imports are enabled.
- On-device storage panel with site usage/quota estimate where available.
- User-initiated persistent-storage request using the Storage API when supported.
- Retry Save flow for quota or other persistence write failures.
- Destructive confirmed Reset that clears saved audio, cues, and app settings.

### Changed
- Cue edits, duplication, deletion/Undo, ordering, and Master volume now save automatically.
- Orphaned audio assets are cleaned after the Undo window instead of being deleted immediately.
- Help and privacy/storage copy now explain local persistence and site-data deletion risk.

## v0.4.0 — Audio Control

- Added per-cue volume controls and session-wide Master volume.
- Added configurable fade-in and automatic fade-out presets per cue.
- Added a separate manual Fade Stop transport action with safe cancellation when playback state changes.
- Added Web Audio GainNode output control with a native volume fallback.
- Cue duplication now preserves volume and fade settings while still sharing source audio bytes.
- Updated cue cards, bilingual help, README files, and release screenshots for the new audio controls.

## 0.3.0 - Cue Points - 2026-09-27

- Added per-cue Start, optional End, and Loop settings while keeping audio assets shared.
- Added an in-editor source preview with seek, current-position capture, and millisecond time entry.
- Added cue-range validation so invalid or inverted ranges cannot be saved.
- Added main-player seeking constrained to the selected cue range.
- Updated elapsed/total time and cue-card progress to use cue-relative timing.
- Stop and replay now return to the cue Start instead of source time zero.
- Added range looping for both custom End points and the natural end of the source file.
- Updated Japanese/English help and release docs while keeping v0.3.0 session-only.

## 0.2.0 - Cue Management - 2026-09-27

- Added a separate management area under every cue so editing actions cannot accidentally start playback.
- Added cue rename with a keyboard-friendly dialog and long-name-safe layout.
- Added cue duplication while reusing the same `AudioAsset` instead of copying audio bytes.
- Added immediate cue deletion with Undo; deleting the active cue stops playback safely and Undo restores it stopped.
- Added desktop Drag & Drop reordering plus explicit Move up / Move down controls for touch and keyboard use.
- Reindex cue order after every duplicate, delete/Undo, and reorder operation.
- Updated Japanese/English help and documentation for the v0.2.0 session-only behavior.
- Kept the v1.0.0 Single HTML Player Export commitment unchanged.

## 0.1.0 - Basic Playback - 2026-09-27

- Started Music Cue Pad from the current Browser Kitty single-HTML app template.
- Added multi-file audio selection and Drag & Drop.
- Added an AudioAsset/Cue split so later versions can create multiple cues from one source file without duplicating audio bytes.
- Added responsive cue buttons with loading, ready, playing, paused, stopped, ended, and failed states.
- Added one-at-a-time playback switching, Pause / Resume, Stop, progress, elapsed time, and duration.
- Added partial import failure handling and a 2 GiB per-file application limit.
- Added Japanese / English UI, real in-app help, and mobile-safe fixed player layout.
- Kept runtime network access blocked with `connect-src 'none'` and added no third-party runtime dependency.
- Defined the staged roadmap to v1.0.0, including Single HTML Player Export as a required v1.0 feature.

