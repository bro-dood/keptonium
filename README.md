# Keptonium

An unofficial Android app for your own [Kept](https://github.com/ericerkz/kept) server.

- Asks for your server's address the first time you open it. A Tailscale address works, as long as Tailscale is connected.
- Can also keep notes on the phone only, without a server.
- Works without Google Play services, so it runs on GrapheneOS and similar.
- Talks only to the server you enter. No analytics, no AI features, no location or microphone permission.
- Has reminders, home screen widgets and sharing into Kept from other apps.

Not made or endorsed by the authors of Kept. Please report problems with this app here, not to them.

## Install

**With Obtainium (updates by itself):** add an app with this address:

    https://github.com/bro-dood/keptonium

**By hand:** download the `.apk` from the [latest release](https://github.com/bro-dood/keptonium/releases/latest).

Every release is signed with the same key. SHA-256 of its certificate:

    7c2c319a96a9002b7bf2896984470da0031631cca39c810f80569abba1330256

The version is Kept's version plus our build number: `1.9.12.1` is the first build on Kept 1.9.12.
The number only shows which Kept the app's pages come from; a server that is a little older or newer is normally fine.

## How it is put together

| Part | What it is |
|---|---|
| `version.env` | the official Kept commit we build on, and our build number |
| `app.env` | the app's name and ID |
| `patches/` | our changes to Kept's pages, as small as possible |
| `shell/` | the native Android app around them: server setup, widgets, reminders, sharing |
| `icon/` | the launcher icon and the script that draws it |
| `build.sh` | puts it all together; GitHub Actions runs it on every push |
| `sign.sh` | signs the result. **The key is not in this repo** |
| `e2e/phone.mjs` | runs the app on an emulated phone against a real Kept server |

The shell comes from [tech-kev/kept](https://github.com/tech-kev/kept), which is where the German comments are from.

Build it yourself with Node 22+, JDK 21 and the Android SDK (platform 36): `./build.sh apk`

## New version of Kept

1. Put the new commit in `version.env` and raise `BUILD` by one. Android refuses updates with a lower or equal number.
2. Push. If a patch no longer applies, the build stops there: fix that patch.
3. When both jobs are green, sign the APK from the draft release "unsigned build" with `sign.sh` and try it on a phone.
4. Publish a release tagged `v<version>` with the signed APK and that build's `source.tar.gz`.

## License

[AGPL-3.0-only](LICENSE), like Kept. Credits, other licenses and the list of changes are in [NOTICE.md](NOTICE.md).
