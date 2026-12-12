# Homebrew

baddy is installed through its own tap, `batuhanbaybas/homebrew-baddy` (file `Casks/baddy.rb`, copied from `baddy.rb`
here):

```bash
brew install --cask batuhanbaybas/baddy/baddy
```

## Releasing

1. Bump `version` in `package.json` (`tauri.conf.json` reads it), commit and push.
2. `git tag v<version> && git push origin v<version>`: `.github/workflows/release.yml` builds a universal `.dmg` and
   attaches it to a draft release.
3. Check and publish the draft, then update `version` and `sha256` in the tap's cask.

Builds are not signed or notarized (macOS is only ad-hoc signed), so the cask removes the quarantine flag after install. The same workflow also builds Linux (`.deb`, `.rpm`, AppImage) and Windows (`.msi`, `.exe`) installers; they are not signed either.
