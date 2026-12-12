# Homebrew cask, tapped straight from this repository (see packaging/homebrew/README.md).
# After each release: set `version` and `sha256` (shasum -a 256 of the .dmg attached to the release).
cask "baddy" do
  version "0.5.0"
  sha256 "cd6b8c53fcb7050bad91db7755151e1ca2f0900738cfddfa6af0bde28be89efd"

  url "https://github.com/batuhanbaybas/baddy/releases/download/v#{version}/baddy_#{version}_universal.dmg"
  name "baddy"
  desc "Review AI-agent-written code line by line"
  homepage "https://github.com/batuhanbaybas/baddy"

  depends_on macos: ">= :monterey"

  app "baddy.app"

  # The app is not notarized yet: remove the quarantine flag so macOS does not call it damaged.
  postflight do
    system_command "/usr/bin/xattr",
                   args: ["-dr", "com.apple.quarantine", "#{appdir}/baddy.app"]
  end

  zap trash: [
    "~/Library/Application Support/com.batuhan.baddy",
    "~/Library/Caches/com.batuhan.baddy",
    "~/Library/WebKit/com.batuhan.baddy",
  ]
end
