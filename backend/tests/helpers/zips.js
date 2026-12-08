// Builds small ZIP files for tests.
const fs = require('fs');
const os = require('os');
const path = require('path');
const AdmZip = require('adm-zip');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aisec-test-'));
let n = 0;

// files: { 'app/main.py': 'print(1)' }  -> path to a new zip
function makeZip(files) {
  const zip = new AdmZip();
  for (const [name, content] of Object.entries(files)) zip.addFile(name, Buffer.from(content));
  n += 1;
  const file = path.join(TMP, `test-${n}.zip`);
  zip.writeZip(file);
  return file;
}

// A zip whose entry is renamed to a malicious path after creation
function makeZipWithEntryName(entryName) {
  const zip = new AdmZip();
  zip.addFile('placeholder.txt', Buffer.from('evil'));
  zip.getEntries()[0].entryName = entryName;
  n += 1;
  const file = path.join(TMP, `evil-${n}.zip`);
  zip.writeZip(file);
  return file;
}

function tmpDir(name) {
  n += 1;
  return path.join(TMP, `${name}-${n}`);
}

module.exports = { makeZip, makeZipWithEntryName, tmpDir, TMP };
