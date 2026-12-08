// Safe ZIP extraction. Uploaded archives are untrusted, so every entry is checked
// BEFORE anything is written to disk:
//  - "zip slip": entry paths like ../../etc/x or C:\x must stay inside the target folder
//  - symlinks are skipped (they could point outside the folder)
//  - "zip bomb": limits on number of entries and total uncompressed size
// Files are only written, never executed.
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const env = require('../../config/env');
const ScanError = require('./ScanError');

const S_IFMT = 0o170000;
const S_IFLNK = 0o120000;

function isSymlink(entry) {
  // Unix file type is stored in the upper 16 bits of the external attributes
  return ((entry.attr >>> 16) & S_IFMT) === S_IFLNK;
}

function isUnsafePath(name) {
  return (
    name.startsWith('/') ||
    /^[a-zA-Z]:/.test(name) || // Windows drive letter
    name.split('/').includes('..') ||
    name.includes('\0')
  );
}

function extractZipSafely(zipPath, destDir, limits = {}) {
  const maxEntries = limits.maxEntries ?? env.upload.zipMaxEntries;
  const maxBytes = limits.maxBytes ?? env.upload.zipMaxUncompressedBytes;

  let zip;
  try {
    zip = new AdmZip(zipPath);
  } catch {
    throw new ScanError('The file is not a valid ZIP archive');
  }

  const entries = zip.getEntries();
  if (entries.length > maxEntries) {
    throw new ScanError(`Archive has too many entries (limit ${maxEntries})`);
  }

  const root = path.resolve(destDir);
  fs.mkdirSync(root, { recursive: true });

  let totalBytes = 0;
  let fileCount = 0;

  for (const entry of entries) {
    const name = entry.entryName.replace(/\\/g, '/');
    if (name.startsWith('__MACOSX/')) continue; // macOS metadata, not code

    if (isUnsafePath(name)) {
      throw new ScanError(`Archive contains an unsafe path: ${name.slice(0, 100)}`);
    }
    const target = path.resolve(root, name);
    if (target !== root && !target.startsWith(root + path.sep)) {
      throw new ScanError(`Archive contains an unsafe path: ${name.slice(0, 100)}`);
    }
    if (isSymlink(entry)) continue;

    if (entry.isDirectory) {
      fs.mkdirSync(target, { recursive: true });
      continue;
    }

    // check declared size first, then the real size after decompression
    totalBytes += entry.header.size;
    if (totalBytes > maxBytes) {
      throw new ScanError(`Archive is too large when extracted (limit ${Math.round(maxBytes / 1048576)} MB)`);
    }
    const data = entry.getData();
    if (data.length !== entry.header.size) {
      throw new ScanError('Archive is corrupted');
    }

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data, { mode: 0o644 });
    fileCount += 1;
  }

  if (fileCount === 0) throw new ScanError('Archive contains no files to scan');
  return { fileCount, totalBytes };
}

module.exports = { extractZipSafely, isUnsafePath };
