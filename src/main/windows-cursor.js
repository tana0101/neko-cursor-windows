/**
 * Windows System Cursor Manager.
 * - Generates authentic .CUR / .ANI files for any (breedId, cursorStyleId) pair
 * - Safely backs up original HKCU\Control Panel\Cursors registry values
 * - Applies cursors live via PowerShell + Win32 SystemParametersInfo(SPI_SETCURSORS)
 * - Restores original or Windows default cursors in one click
 * - Can export a standalone Windows cursor pack folder with an install/uninstall .ps1 script
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const NekoCursors = require('../shared/cursor-sprites');
const NekoBreeds = require('../shared/breeds');
const { encodeCUR, encodeANI } = require('./cursor-binary');

const REGISTRY_ROLES = [
  { key: 'Arrow', ext: 'cur', animated: false },
  { key: 'Hand', ext: 'cur', animated: false },
  { key: 'Wait', ext: 'ani', animated: true },
  { key: 'AppStarting', ext: 'ani', animated: true },
  { key: 'IBeam', ext: 'cur', animated: false },
  { key: 'Help', ext: 'cur', animated: false }
];

function runPowerShell(script) {
  return new Promise((resolve, reject) => {
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { windowsHide: true, timeout: 15000 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(`PowerShell error: ${stderr || err.message}`));
        } else {
          resolve((stdout || '').trim());
        }
      }
    );
  });
}

/**
 * Generates all .cur and .ani files for a (breedId, styleId, renderStyle) tuple into targetDir.
 * Returns a map of { Arrow: '/abs/path/Arrow.cur', Wait: '/abs/path/Wait.ani', ... }.
 */
function generateCursorPackFiles(breedId, styleId, targetDir, renderStyle) {
  fs.mkdirSync(targetDir, { recursive: true });
  const files = {};
  const mode = renderStyle === 'anime' ? 'anime' : 'pixel';

  for (const role of REGISTRY_ROLES) {
    const filePath = path.join(targetDir, `${role.key}.${role.ext}`);
    if (role.animated) {
      const frames = [0, 1, 2, 3].map((f) =>
        NekoCursors.renderCursorFrame(styleId, breedId, role.key, f, mode)
      );
      const aniBuf = encodeANI(frames, NekoCursors.SIZE, NekoCursors.SIZE, 10);
      fs.writeFileSync(filePath, aniBuf);
    } else {
      const frame = NekoCursors.renderCursorFrame(styleId, breedId, role.key, 0, mode);
      const curBuf = encodeCUR(
        frame.rgba,
        NekoCursors.SIZE,
        NekoCursors.SIZE,
        frame.hotspot.x,
        frame.hotspot.y
      );
      fs.writeFileSync(filePath, curBuf);
    }
    files[role.key] = filePath;
  }

  return files;
}

class WindowsCursorManager {
  constructor(storageDir) {
    this.storageDir = storageDir;
    this.backupFile = path.join(storageDir, 'original-cursors-backup.json');
    this.isWindows = process.platform === 'win32';
  }

  async ensureBackup() {
    if (!this.isWindows) return;
    if (fs.existsSync(this.backupFile)) return;

    fs.mkdirSync(this.storageDir, { recursive: true });
    const keys = REGISTRY_ROLES.map((r) => `'${r.key}'`).join(',');
    const ps = `
$reg = Get-ItemProperty -Path 'HKCU:\\Control Panel\\Cursors' -ErrorAction SilentlyContinue
$out = @{}
foreach ($k in @(${keys})) {
  if ($null -ne $reg -and $reg.PSObject.Properties.Name -contains $k) {
    $out[$k] = [string]$reg.$k
  } else {
    $out[$k] = ''
  }
}
$out | ConvertTo-Json -Compress
`;
    const json = await runPowerShell(ps);
    const parsed = json ? JSON.parse(json) : {};
    fs.writeFileSync(this.backupFile, JSON.stringify(parsed, null, 2), 'utf8');
  }

  async applyCursorTheme(breedId, styleId, renderStyle) {
    const mode = renderStyle === 'anime' ? 'anime' : 'pixel';
    const packDir = path.join(this.storageDir, 'cursors', `${breedId}-${styleId}-${mode}`);
    const files = generateCursorPackFiles(breedId, styleId, packDir, mode);

    if (!this.isWindows) {
      return {
        ok: true,
        simulated: true,
        message: '非 Windows 系統：已生成 .cur/.ani 游標檔（在 Windows 上執行時將自動套用系統游標）',
        packDir,
        files
      };
    }

    await this.ensureBackup();

    const breed = NekoBreeds.getBreed(breedId);
    const style = NekoCursors.getCursorStyle(styleId);
    const setLines = Object.entries(files).map(([roleKey, filePath]) => {
      const escaped = filePath.replace(/'/g, "''");
      return `Set-ItemProperty -Path $regPath -Name '${roleKey}' -Value '${escaped}'`;
    });

    const schemeName = `NekoCursor (${breed.enName} - ${style.enName})`.replace(/'/g, "''");
    const ps = `
$regPath = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $regPath -Name '(Default)' -Value '${schemeName}'
Set-ItemProperty -Path $regPath -Name 'Scheme Source' -Value 1 -Type DWord
${setLines.join('\n')}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NekoWinCursor {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[void][NekoWinCursor]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 0x03)
Write-Output 'OK'
`;

    await runPowerShell(ps);
    return {
      ok: true,
      simulated: false,
      message: `已套用 Windows 游標：${breed.name} × ${style.name}`,
      packDir,
      files
    };
  }

  async restoreDefaultCursors() {
    if (!this.isWindows) {
      return {
        ok: true,
        simulated: true,
        message: '非 Windows 系統：還原功能會在 Windows 上自動恢復預設游標'
      };
    }

    let backup = {};
    if (fs.existsSync(this.backupFile)) {
      try {
        backup = JSON.parse(fs.readFileSync(this.backupFile, 'utf8'));
      } catch (_) {
        backup = {};
      }
    }

    const restoreLines = REGISTRY_ROLES.map((role) => {
      const val = (backup[role.key] || '').replace(/'/g, "''");
      return `Set-ItemProperty -Path $regPath -Name '${role.key}' -Value '${val}'`;
    });

    const ps = `
$regPath = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $regPath -Name '(Default)' -Value ''
Set-ItemProperty -Path $regPath -Name 'Scheme Source' -Value 0 -Type DWord
${restoreLines.join('\n')}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NekoWinCursorRestore {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[void][NekoWinCursorRestore]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 0x03)
Write-Output 'OK'
`;

    await runPowerShell(ps);
    return {
      ok: true,
      simulated: false,
      message: '已安全還原回 Windows 原始游標！'
    };
  }

  /**
   * Exports a portable folder containing .cur/.ani + one-click Install.ps1 & Restore.ps1.
   */
  exportStandalonePack(breedId, styleId, outputDir, renderStyle) {
    const mode = renderStyle === 'anime' ? 'anime' : 'pixel';
    const files = generateCursorPackFiles(breedId, styleId, outputDir, mode);
    const breed = NekoBreeds.getBreed(breedId);
    const style = NekoCursors.getCursorStyle(styleId);

    const installPs = `# NekoCursor One-Click Windows Installer (${breed.name} - ${style.name})
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$regPath = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $regPath -Name '(Default)' -Value 'NekoCursor ${breed.enName}'
Set-ItemProperty -Path $regPath -Name 'Scheme Source' -Value 1 -Type DWord
${REGISTRY_ROLES.map((r) => `Set-ItemProperty -Path $regPath -Name '${r.key}' -Value (Join-Path $dir '${r.key}.${r.ext}')`).join('\n')}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NekoCursorApply {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[void][NekoCursorApply]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 0x03)
Write-Host "已套用 NekoCursor (${breed.name} - ${style.name})！" -ForegroundColor Green
`;

    const restorePs = `# NekoCursor Restore Windows Default Cursors
$regPath = 'HKCU:\\Control Panel\\Cursors'
Set-ItemProperty -Path $regPath -Name '(Default)' -Value ''
Set-ItemProperty -Path $regPath -Name 'Scheme Source' -Value 0 -Type DWord
${REGISTRY_ROLES.map((r) => `Set-ItemProperty -Path $regPath -Name '${r.key}' -Value ''`).join('\n')}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class NekoCursorReset {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[void][NekoCursorReset]::SystemParametersInfo(0x0057, 0, [IntPtr]::Zero, 0x03)
Write-Host "已還原 Windows 預設游標！" -ForegroundColor Cyan
`;

    fs.writeFileSync(path.join(outputDir, 'Install-Cursor.ps1'), installPs, 'utf8');
    fs.writeFileSync(path.join(outputDir, 'Restore-Default.ps1'), restorePs, 'utf8');

    return { outputDir, files };
  }
}

module.exports = {
  REGISTRY_ROLES,
  generateCursorPackFiles,
  WindowsCursorManager
};
