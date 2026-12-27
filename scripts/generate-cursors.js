#!/usr/bin/env node
/**
 * Batch generates standalone Windows .CUR / .ANI cursor packs for all:
 *   7 photo-matched cat breeds x 5 cursor toys x 2 visual styles (pixel & anime)
 * (plus one-click Install-Cursor.ps1 & Restore-Default.ps1 scripts) into ./cursor-packs/
 */
'use strict';

const fs = require('fs');
const path = require('path');
const NekoBreeds = require('../src/shared/breeds');
const NekoCursors = require('../src/shared/cursor-sprites');
const { WindowsCursorManager } = require('../src/main/windows-cursor');

const outRoot = path.resolve(__dirname, '..', 'cursor-packs');
fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });

const manager = new WindowsCursorManager(outRoot);
const RENDER_STYLES = ['pixel', 'anime'];

let totalPacks = 0;
let totalFiles = 0;

for (const mode of RENDER_STYLES) {
  for (const breed of NekoBreeds.BREEDS) {
    for (const style of NekoCursors.CURSOR_STYLES) {
      const dir = path.join(outRoot, mode, `${breed.id}-${style.id}`);
      const { files } = manager.exportStandalonePack(breed.id, style.id, dir, mode);
      totalPacks++;
      totalFiles += Object.keys(files).length;
    }
  }
}

console.log(`Generated ${totalPacks} Windows cursor packs (${totalFiles} .cur/.ani files + PS1 installers) across pixel/ and anime/ in ${outRoot}`);
