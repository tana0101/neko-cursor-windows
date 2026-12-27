/**
 * Lightweight zero-native-dependency Windows global mouse button detector.
 * Uses built-in PowerShell + Win32 GetAsyncKeyState so the cat reacts to
 * left-clicks (paw swat!) and right-clicks (curious "?"!) across all Windows apps
 * without needing C++ compilation or node-gyp.
 */
'use strict';

const { spawn } = require('child_process');
const { EventEmitter } = require('events');

class WindowsMouseHook extends EventEmitter {
  constructor() {
    super();
    this.proc = null;
  }

  start() {
    if (process.platform !== 'win32' || this.proc) return;

    const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NekoMousePoll {
  [DllImport("user32.dll")]
  public static extern short GetAsyncKeyState(int vKey);
}
"@
$prevL = $false
$prevR = $false
$prevM = $false
while ($true) {
  $l = ([NekoMousePoll]::GetAsyncKeyState(0x01) -band 0x8000) -ne 0
  $r = ([NekoMousePoll]::GetAsyncKeyState(0x02) -band 0x8000) -ne 0
  $m = ([NekoMousePoll]::GetAsyncKeyState(0x04) -band 0x8000) -ne 0
  if ($l -and -not $prevL) { [Console]::Out.WriteLine("left"); [Console]::Out.Flush() }
  if ($r -and -not $prevR) { [Console]::Out.WriteLine("right"); [Console]::Out.Flush() }
  if ($m -and -not $prevM) { [Console]::Out.WriteLine("wheel"); [Console]::Out.Flush() }
  $prevL = $l
  $prevR = $r
  $prevM = $m
  Start-Sleep -Milliseconds 35
}
`;

    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
    this.proc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
    );

    let buffer = '';
    this.proc.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      for (const line of lines) {
        const btn = line.trim();
        if (btn === 'left' || btn === 'right' || btn === 'wheel') {
          this.emit('click', btn);
        }
      }
    });

    this.proc.on('exit', () => {
      this.proc = null;
    });
  }

  stop() {
    if (this.proc) {
      try {
        this.proc.kill();
      } catch (_) {
        // ignore
      }
      this.proc = null;
    }
  }
}

module.exports = { WindowsMouseHook };
