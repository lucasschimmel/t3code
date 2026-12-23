// @ts-nocheck -- throwaway e2e proof
import { spawn } from "node:child_process"; import * as fs from "node:fs"; import * as os from "node:os"; import * as path from "node:path";
// One PowerShell process sends real Windows input: keys through keybd_event, clicks through mouse_event.
export const input = () => {
  const f = path.join(os.tmpdir(), "e2e-input.ps1");
  fs.writeFileSync(f, `
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class U { [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e); [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); public struct R { public int L, T, Ri, B; } }
'@
[void][U]::SetProcessDPIAware()
$z=[UIntPtr]::Zero
function E($k) { if ((0x21..0x2E) -contains $k) { 1 } else { 0 } }
[Console]::Out.WriteLine('ready')
while ($null -ne ($l = [Console]::In.ReadLine())) { $a = $l.Split(' ')
  switch ($a[0]) {
    'key' { $ks = $a[1].Split('+') | % { [Convert]::ToByte($_,16) }; foreach ($k in $ks) { [U]::keybd_event($k,0,(E $k),$z); Start-Sleep -Milliseconds 15 }; Start-Sleep -Milliseconds 40; [array]::Reverse($ks); foreach ($k in $ks) { [U]::keybd_event($k,0,(2 -bor (E $k)),$z) } }
    'hold' { $k=[Convert]::ToByte($a[1],16); for ($i=0;$i -lt [int]$a[2];$i++) { [U]::keybd_event($k,0,0,$z); Start-Sleep -Milliseconds 35 }; [U]::keybd_event($k,0,2,$z) }
    'click' { [void][U]::SetCursorPos([int]$a[1],[int]$a[2]); Start-Sleep -Milliseconds 60; [U]::mouse_event(2,0,0,0,$z); Start-Sleep -Milliseconds 40; [U]::mouse_event(4,0,0,0,$z) }
    'down' { [U]::mouse_event(2,0,0,0,$z) }
    'up' { [U]::mouse_event(4,0,0,0,$z) }
    'move' { [void][U]::SetCursorPos([int]$a[1],[int]$a[2]) }
  }
  $h=[U]::GetForegroundWindow(); $r=New-Object U+R; [void][U]::GetWindowRect($h,[ref]$r); [uint32]$p=0
  [Console]::Out.WriteLine("ok $($r.L) $($r.T) $($r.Ri) $($r.B) caption=$(([U]::GetWindowLong($h,-16) -band 0xC00000) -ne 0)")
}`);
  const c = spawn("pwsh", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", f], { stdio: ["pipe", "pipe", "inherit"] });
  let buf = ""; const waits: ((s: string) => void)[] = []; const got: string[] = [];
  c.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); const w = waits.shift(); if (w) w(l); else got.push(l); } });
  const line = () => new Promise<string>((r) => { const g = got.shift(); if (g !== undefined) r(g); else waits.push(r); });
  return { ready: line, send: async (s: string) => { c.stdin.write(s + "\n"); return line(); }, stop: () => { c.stdin.end(); c.kill(); } };
};
