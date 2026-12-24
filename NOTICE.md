# Credits and licenses

Keptonium is an **unofficial, modified version of Kept** for Android. It is not made, endorsed or
supported by the authors of Kept. "Kept" and its logo belong to them.

Copyright (c) 2026 ericerkz (Kept) and the authors of the parts below.
Licensed under the GNU Affero General Public License, version 3 only (AGPL-3.0-only); the full text is in
`LICENSE` (`LICENSE.txt` inside the APK). There is no warranty, to the extent the law allows.
The complete source of every APK is attached to its release at https://github.com/bro-dood/keptonium/releases

## What it is made from

| Part | From | License |
|---|---|---|
| The app's pages | [ericerkz/kept](https://github.com/ericerkz/kept), commit in `version.env` | AGPL-3.0-only |
| The Android shell | `apps/android` of [tech-kev/kept](https://github.com/tech-kev/kept), commit 9757145 | AGPL-3.0-only |
| Kept's first UI | [aBrihoum/google-keep-clone](https://github.com/aBrihoum/google-keep-clone) | MIT, below |
| Material Symbols, Material Icons | Google | Apache 2.0 |
| Lobster Two, Roboto | Pablo Impallari and Igino Marini; the Roboto authors | SIL OFL 1.1 |
| Photo conversion: heic-to 1.6.7 with libheif | [hoppergee/heic-to](https://github.com/hoppergee/heic-to), [strukturag/libheif](https://github.com/strukturag/libheif) | LGPL-3.0 |
| Capacitor | Ionic | MIT |
| AndroidX, Jetpack Compose, Kotlin, kotlinx.coroutines, AndroidSVG | Google, JetBrains, Paul LeBeau | Apache 2.0 |

The JavaScript libraries inside the pages are listed with their licenses in `3rdpartylicenses.txt` in the APK.
The font and icon licenses are in `assets/fonts`, `assets/images/svg` (Apache 2.0) and `assets/vendor` there.

## What was changed (since 2026-12-24)

- New name, app ID and launcher icon.
- Kept's pages: no requests to Google for fonts (they come with the app), no Smart Capture, no location
  reminders, no sample photos, and five unused background pictures removed. See `patches/` and `build.sh`.
- The Android shell: Smart Capture (ML Kit, MediaPipe, microphone) and location reminders (Play services,
  location permission, OpenStreetMap lookups) removed, along with the parts that need tech-kev's own
  frontend or server. A small fix for the menu icon in light mode.

## google-keep-clone and Capacitor: MIT License

Copyright (c) 2026 Abdjalil Brihoum
Copyright (c) 2017-present Drifty Co.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
