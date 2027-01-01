# Music Cue Pad

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-music-cue-pad/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-music-cue-pad/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

[日本語版 README](README.ja.md)

Add music and sound effects to a board of numbered play buttons. Your audio stays in your browser.

## 🚀 Live demo

### [Open Music Cue Pad on GitHub Pages](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

GitHub Pages delivers the initial HTML. After it loads, audio import, cue editing, playback, local saving, backup, and player export are processed locally on your device. The audio files you select are not uploaded by the app.

[![Music Cue Pad screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-music-cue-pad/)

## Features

- **Find a cue without playing it**: Search by number or name using the magnifying glass in the player. Jumping to a button leaves the current track and Play next unchanged.
- **Listen before saving**: Preview the source to find a starting point, then preview the range, volume, fades and loop together. The original file stays intact.
- **Use Playback view**: Hide editing controls and use larger buttons. The countdown replaces the duration without moving the buttons. Fullscreen and Keep Screen On are available on supported devices.
- **Play the next cue manually**: Play next starts the first cue when none is selected, or the following cue after Stop or Finished. It never advances automatically, wraps or skips unavailable cues. This works in exported HTML too.
- **Take a board with you**: This browser saves your audio and settings automatically. For another device, export an editable `.bkcue` backup or a single playback-only HTML file.
- **Work offline**: Open the downloaded file without an internet connection or an account. Switch between Japanese and English at any time.

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-music-cue-pad/). No installation or account is required.

### Use the single HTML file

1. Download `htmlapps-music-cue-pad-v<version>.html` from the [latest release](https://github.com/ttomohisa/htmlapps-music-cue-pad/releases/latest) or use `music-cue-pad.html` at the root of this repository.
2. Open it in a current browser.
3. Add your audio files and start building the playback board.

### Build the self-contained file locally

1. Download or clone this repository.
2. Double-click `build-standalone.bat` on Windows.
3. Copy the generated `dist/index.html` or `dist/index.self-extract.html` wherever you need it.
4. Open the file later without installing Music Cue Pad.

The default build also refreshes the tracked `music-cue-pad.html` release. Builds with an explicit `-OutputPath` leave it unchanged. To update the tracked file, commit the source changes first, run the default build and `scripts/check-repository.ps1`, then commit the generated HTML. This records the source commit in Help. Builds from a source archive or modified inputs omit the commit ID.

The current app has no third-party runtime dependency. Python, Node.js, and a local web server are not required for normal use.

## Usage

Open **? → About this app** at the bottom of Help for the version, build time (UTC), and MIT license. The desktop footer also links to the GitHub repository.

1. Choose one or more audio files. On desktop you can also drop them onto the file picker.
2. Press a numbered button to play. Press it again to pause or resume, or press a different button to switch tracks.
3. Select the magnifying glass in the bottom player. Enter the number or part of the name and choose a match to move to that button. It stays in view when the current track finishes. Press the button separately to start playback.
4. Select the pencil icon to edit the button label, range, volume, fades, loop and shortcut. Preview your settings, then choose **Save**.
5. Drag the handle to reorder a cue, or focus the handle with Tab and press ArrowUp or ArrowDown. After you confirm a deletion, **Undo** remains available briefly.
6. Adjust Master volume above the buttons. Use the bottom player to seek, pause, resume, fade out or stop. **Stop** returns to the start of the cue.
7. In **Playback view** you can still find a cue. Non-looping cues show **Ending soon** during the final 10 seconds. Press and hold the exit button to return to editing.
8. Check **On-device storage** for the save status. **Delete all** permanently removes the audio and settings after confirmation. Make a backup first if you need the board.
9. Under **Backup**, save a `.bkcue` file to keep editing on another device. Loading a backup replaces the current board after you confirm.
10. Under **Playback HTML**, enter a filename and select **Export playback HTML**. For either export format, wait for audio to finish loading and remove any tracks that could not be read.

Supported audio formats depend on the browser and operating system. The app accepts common browser audio formats including MP3, WAV, M4A/AAC, OGG/Opus, WebM audio, and FLAC where supported.

### Playback range and previews

Move the two handles or enter a time such as `0:42.500`. Leave End blank to play to the end of the source file.

- **Preview source** plays from the preview cursor without applying the cue range, cue volume, fades or loop.
- **Preview settings** starts at the edited Start point and applies the current range, volume, fades and loop. You can change the volume, fades and loop while listening. Changing the range or seeking stops this preview. The board only changes when you select **Save**.

Both previews are silent at 0% Master volume. Starting a preview pauses any track playing on the board. It does not resume automatically.

### Playback HTML export

Playback HTML export creates one self-contained file containing the required UI, JavaScript, cue metadata, and referenced audio bytes.

- Cue order, Start / End, cue volume, fades, Loop, trigger keys, and Master volume are carried over.
- The exported file is for playback only. Search, editing and automatic board saving are available only in the main app.
- Above 100 MiB of source audio, the app asks for confirmation before creating the HTML.
- Above 250 MiB of source audio, single-HTML player export is blocked and `.bkcue` is recommended instead.

Use `.bkcue` to continue editing or playback HTML to share a ready-to-play board. **Both include the full original audio files, even outside the selected ranges.**

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Assigned `0–9` / `A–Z` | Play the assigned cue |
| `Space` | Play / Pause |
| `R` | Restart the active cue from its Start point |
| `F` | Fade Stop |
| `Esc` | Cancel a pending drag and stop the selected cue immediately |
| `←` / `→` / `↑` / `↓` on a playback button | Move focus between cue buttons |
| `↑` / `↓` on a reorder handle | Move that cue one position (editing view only) |
| `Home` / `End` | Move focus to the first / last cue |

`R` and `F` are reserved and cannot be assigned as cue trigger keys. Shortcuts are ignored while typing, composing text with an IME or using a dialog. Space on a focused cue button plays or pauses that cue.

## Publish with GitHub Pages

The repository includes a workflow that builds the standalone HTML and deploys it to GitHub Pages.

1. Push the repository to GitHub as `htmlapps-music-cue-pad`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run the Pages workflow from the Actions tab.
4. After a successful deployment, the app is available at `https://ttomohisa.github.io/htmlapps-music-cue-pad/`.

The deployed page still performs user-audio processing locally in the browser.

### Releases after merge

When changing versions, update `app.config.json` and add a matching version section in `CHANGELOG.md` in the PR.

A push to `main` that changes `app.config.json` triggers `release-on-merge.yml`. After the standalone build and tests pass, it tags the pushed commit and creates a GitHub Release with the readable HTML, self-extracting HTML, ZIP, and SHA256 checksums. An existing tag with a release is skipped. A tag without a release stops the workflow. Updating a PR does not publish anything.

## Development and build layout

Repository validation requires Node.js 22 or newer for dependency-free playback regression tests. Normal app use and standalone building do not require Node.js.


```text
.
├─ src/index.template.html       # Editable application source
├─ app.config.json               # App metadata and version
├─ dependencies.json             # Embedded dependency declaration
├─ assets/
│  ├─ favicon.svg                # Canonical app / favicon icon
│  ├─ screenshot.png
│  ├─ screenshot-en.png
│  └─ screenshot-mobile.png
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone HTML builder
├─ scripts/check-repository.ps1  # Repository / release validation
├─ dist/index.html               # Generated readable single HTML
└─ dist/index.self-extract.html  # Generated gzip self-extract HTML
```

Do not edit generated files under `dist/` directly. Update `src/index.template.html` and rebuild.

### Build

On Windows:

```powershell
.\build-standalone.bat
```

Full repository validation:

```powershell
.\scripts\check-repository.ps1
```

After building, open both generated HTML variants and verify the main workflow with the network disconnected.

## Privacy and runtime network protection

Music Cue Pad is designed for fully local processing.

- Selected audio is read and played in the browser.
- The app does not upload selected audio to a server.
- Runtime CSP contains `connect-src 'none'`.
- There is no account, analytics, telemetry, or cloud storage in the app.
- The app uses IndexedDB in this browser to store audio and settings for the current site. When opening a local HTML file (`file://`), storage may be unavailable or lost on reload. Check the save status and keep a `.bkcue` backup.
- Clearing browser site data can remove the stored board.
- Persistent-storage permission reduces eviction risk where supported, but it is not a backup guarantee. Keep `.bkcue` backups for important boards.
- The GitHub Pages version requires the initial HTML request. Opening `dist/index.html` locally allows use without that initial network request.

## Limitations

- Actual audio codec support varies by browser and operating system.
- Screen Wake Lock and Fullscreen depend on browser support and may require a secure context or user gesture.
- Browser background playback behavior can change when the screen is locked or the tab is suspended by the operating system.
- The product contract accepts individual files up to 2 GiB, but practical memory/storage limits can be lower on mobile devices.
- Large boards consume IndexedDB quota and can take time to restore or back up.
- Playback HTML export embeds audio directly into the output, so file size grows with the source audio. It is intentionally blocked above 250 MiB of source audio.
- Clearing site data deletes the locally saved editable board unless you have a `.bkcue` backup.
- Music Cue Pad is a cue player, not a DAW or audio editor; it does not modify the original audio file.

## Dependencies

Music Cue Pad has no third-party runtime library dependency. Playback, storage, ZIP backup, range controls, and HTML export use browser APIs and application code included in the standalone HTML.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency notices.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address, even offline. When the build identifies a source commit, the address points to that revision. **Copy version info** includes the distribution variant and available commit ID. Your input and filenames stay out of the clipboard.
