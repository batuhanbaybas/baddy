# Template for the cask in the tap repository (batuhanbaybas/homebrew-baddy, file Casks/baddy.rb).
# After each release: set `version` and `sha256` (shasum -a 256 baddy_<version>_universal.dmg).
cask "baddy" do
  version "0.5.0"
  sha256 "REPLACE_WITH_DMG_SHA256"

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
