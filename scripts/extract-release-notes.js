/**
 * Extracts version-specific release notes from CHANGELOG.md and combines them
 * with the standard NekoCursor Windows download guide for GitHub Releases.
 *
 * Usage:
 *   node scripts/extract-release-notes.js v1.2.1
 *   node scripts/extract-release-notes.js v1.2.1 --out release-notes.md
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractChangelogSection(changelogText, tag) {
  const normalized = String(tag || '').trim();
  const bare = normalized.replace(/^v/i, '');
  const withV = `v${bare}`;
  const headerRe = new RegExp(
    `^##\\s+\\[(?:${escapeRegExp(withV)}|${escapeRegExp(bare)})\\][^\\n]*$`,
    'm'
  );
  const match = headerRe.exec(changelogText);
  if (!match) return null;

  const startIdx = match.index + match[0].length;
  const rest = changelogText.slice(startIdx);
  const nextHeader = rest.search(/^##\s+\[/m);
  const section = (nextHeader >= 0 ? rest.slice(0, nextHeader) : rest).trim();
  return section || null;
}

function getFallbackCommits(tag) {
  try {
    const tagsRaw = execSync('git tag --sort=-v:refname', { encoding: 'utf8' }).trim();
    const tags = tagsRaw ? tagsRaw.split(/\r?\n/).filter(Boolean) : [];
    const idx = tags.indexOf(tag);
    const prevTag = idx >= 0 ? tags[idx + 1] : tags[0];
    const range = prevTag ? `${prevTag}..HEAD` : '-n 10';
    const log = execSync(`git log ${range} --pretty=format:"- %s"`, { encoding: 'utf8' }).trim();
    return log || null;
  } catch (_) {
    return null;
  }
}

function buildReleaseNotes(tag, changelogPath) {
  const filePath = changelogPath || path.join(__dirname, '..', 'CHANGELOG.md');
  let section = null;
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    section = extractChangelogSection(content, tag);
  }
  if (!section) {
    const fallback = getFallbackCommits(tag);
    if (fallback) {
      section = `### 📝 本次變更\n${fallback}`;
    }
  }

  const lines = [
    `## NekoCursor ${tag} — 貓咪游標夥伴（Windows 版）`,
    ''
  ];

  if (section) {
    lines.push(section, '', '---', '');
  }

  lines.push(
    '### 📦 下載說明',
    '- **`NekoCursor-Windows-Portable.exe`**（推薦）：免安裝單一執行檔，下載後直接雙擊就能用！',
    '- **`NekoCursor-Windows-Setup.exe`**：標準安裝版（會建立桌面捷徑）。',
    '- **`NekoCursor-CursorPacks-100sets.zip`**：獨立 100 組 `.cur` / `.ani` Windows 游標安裝包（內附 PowerShell 一鍵套用與還原腳本）。',
    '',
    '> Windows 首次執行未簽章執行檔若跳出 SmartScreen 藍窗，點「**其他資訊 → 仍要執行**」即可；若有疑慮也可安裝 Node.js 20+ 從原始碼自行啟動（不會被阻擋）。'
  );

  return lines.join('\n') + '\n';
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const tag = args[0] || `v${require('../package.json').version}`;
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;

  const notes = buildReleaseNotes(tag);
  if (outPath) {
    fs.writeFileSync(outPath, notes, 'utf8');
  } else {
    process.stdout.write(notes);
  }
}

module.exports = {
  extractChangelogSection,
  buildReleaseNotes
};
