const ScanError = require('../ScanError');

// "/src/app/main.py" or "./app/main.py" -> "app/main.py"
function relativePath(p) {
  return String(p || '').replace(/\\/g, '/').replace(/^\/?src\//, '').replace(/^\.\//, '');
}

function parseJson(stdout, tool) {
  try {
    return JSON.parse(stdout);
  } catch {
    throw new ScanError(`${tool} returned output that could not be read`);
  }
}

module.exports = { relativePath, parseJson };
