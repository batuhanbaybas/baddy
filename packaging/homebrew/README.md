# Homebrew

The cask lives in this repository (`Casks/baddy.rb`), so there is no separate tap repository. Install:

```bash
brew tap batuhanbaybas/baddy https://github.com/batuhanbaybas/baddy
brew trust batuhanbaybas/baddy
brew install --cask baddy
```

Newer Homebrew refuses casks from third-party taps until the user trusts them (`brew trust`).

## Releasing

1. Bump `version` in `package.json` (`tauri.conf.json` reads it), commit and push.
2. `git tag v<version> && git push origin v<version>`: `.github/workflows/release.yml` builds the installers (macOS
   universal `.dmg`, Linux `.deb` / `.rpm` / AppImage, Windows `.msi` / `.exe`) and attaches them to a draft release.
3. Check and publish the draft, then set `version` and `sha256` (`shasum -a 256` of the released `.dmg`) in
   `Casks/baddy.rb` and push.

Builds are not signed or notarized (macOS is only ad-hoc signed), so the cask removes the quarantine flag after install.
