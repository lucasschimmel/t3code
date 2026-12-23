// throwaway e2e probe
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { it } from "vite-plus/test";
const run = (name: string, cmd: string, timeout = 25_000) => {
  const r = spawnSync("bash", ["-c", cmd], { encoding: "utf8", timeout });
  fs.writeSync(1, `PROBE ${name} [${r.status ?? r.signal}] ${(r.stdout + r.stderr).trim().slice(0, 1800)}\n`);
};
it("probe", { timeout: 400_000 }, () => {
  run("os", "sw_vers; uname -m; sysctl -n hw.ncpu hw.memsize; id -un; csrutil status; launchctl managername");
  run("console", "stat -f %Su /dev/console; system_profiler SPDisplaysDataType | tail -25");
  run("shot", "screencapture -x /tmp/a.png; ls -l /tmp/a.png; sips -g pixelWidth -g pixelHeight /tmp/a.png");
  run("sysevents", `osascript -e 'tell application "System Events" to get name of every process whose visible is true'`);
  run("keystroke", `osascript -e 'tell application "System Events" to key code 53'`);
  run("ax", `osascript -e 'tell application "System Events" to tell process "Finder" to get name of every menu bar item of menu bar 1'`);
  fs.writeFileSync("/tmp/p.swift", `import Cocoa\nimport ApplicationServices\nprint("AXTrusted", AXIsProcessTrusted(), "post", CGPreflightPostEventAccess(), "screen", CGPreflightScreenCaptureAccess())\nlet a = NSEvent.mouseLocation\nCGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: CGPoint(x: 333, y: 222), mouseButton: .left)?.post(tap: .cghidEventTap)\nusleep(400000)\nprint("mouse", a, NSEvent.mouseLocation, NSScreen.main?.frame as Any)\n`);
  run("swift", "swiftc -O /tmp/p.swift -o /tmp/p && /tmp/p", 120_000);
  run("tcc", `sqlite3 "/Library/Application Support/com.apple.TCC/TCC.db" "select service,client,auth_value from access" | head -40`);
  run("say", "say -v '?' | head -4; say -o /tmp/s.wav --data-format=LEI16@48000 'Explain this'; ls -l /tmp/s.wav");
  run("vo", "ls /System/Library/CoreServices/VoiceOver.app/Contents/MacOS; defaults read com.apple.VoiceOver4/default 2>&1 | head; ls -la /private/var/db/Accessibility 2>&1");
  run("tools", "which pwsh ffmpeg cargo codex claude node vp safaridriver; xcodebuild -version; pgrep -lf Finder; security default-keychain");
  run("safari", "ls -d /Applications/Safari.app; ls -d '/Applications/Google Chrome.app'; safaridriver --version");
});
