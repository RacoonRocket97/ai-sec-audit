const fs = require('fs');
const path = require('path');
const { extractZipSafely, isUnsafePath } = require('../../src/services/scanner/zip.service');
const { makeZip, makeZipWithEntryName, tmpDir, TMP } = require('../helpers/zips');

describe('safe ZIP extraction', () => {
  it('extracts a normal archive', () => {
    const dest = tmpDir('ok');
    const result = extractZipSafely(makeZip({ 'app/main.py': 'print(1)', 'README.md': '# hi' }), dest);
    expect(result.fileCount).toBe(2);
    expect(fs.readFileSync(path.join(dest, 'app/main.py'), 'utf8')).toBe('print(1)');
  });

  it.each(['../evil.txt', 'a/../../evil.txt', '/etc/evil.txt', 'C:/evil.txt'])(
    'rejects the unsafe path %s (zip slip)',
    (entryName) => {
      const dest = tmpDir('slip');
      expect(() => extractZipSafely(makeZipWithEntryName(entryName), dest)).toThrow(/unsafe path/);
      expect(fs.existsSync(path.join(TMP, 'evil.txt'))).toBe(false);
    },
  );

  it('rejects archives with too many entries', () => {
    const files = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`f${i}.py`, 'x']));
    expect(() => extractZipSafely(makeZip(files), tmpDir('many'), { maxEntries: 5 })).toThrow(/too many entries/);
  });

  it('rejects archives that are too large when extracted (zip bomb)', () => {
    const zip = makeZip({ 'big.txt': 'A'.repeat(5000) }); // compresses to a few bytes
    expect(() => extractZipSafely(zip, tmpDir('bomb'), { maxBytes: 1000 })).toThrow(/too large/);
  });

  it('rejects an archive without files', () => {
    expect(() => extractZipSafely(makeZip({}), tmpDir('empty'))).toThrow(/no files/);
  });

  it('rejects a file that is not a zip', () => {
    const fake = path.join(TMP, 'fake.zip');
    fs.writeFileSync(fake, 'not a zip');
    expect(() => extractZipSafely(fake, tmpDir('fake'))).toThrow(/not a valid ZIP/);
  });

  it('detects unsafe paths', () => {
    expect(isUnsafePath('src/app.py')).toBe(false);
    expect(isUnsafePath('../x')).toBe(true);
  });
});
