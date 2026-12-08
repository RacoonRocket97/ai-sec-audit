// An expected scan problem whose message is safe to show to the user
// (stored in scans.error_message). Any other error is shown as a generic message.
class ScanError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ScanError';
  }
}

module.exports = ScanError;
