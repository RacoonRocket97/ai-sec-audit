// Receives the uploaded .zip (multipart field "archive").
// Checks: one file, size limit, .zip extension, and real ZIP signature ("PK\x03\x04").
// The file gets a random name on disk - the user's file name is never used as a path.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

fs.mkdirSync(env.storage.uploadsDir, { recursive: true });

const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

const uploader = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, env.storage.uploadsDir),
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.zip`),
  }),
  limits: { fileSize: env.upload.maxBytes, files: 1, fields: 5 },
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== '.zip') {
      return cb(new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only .zip archives are accepted'));
    }
    return cb(null, true);
  },
}).single('archive');

async function hasZipSignature(filePath) {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(4);
    await handle.read(buffer, 0, 4, 0);
    return buffer.equals(ZIP_SIGNATURE);
  } finally {
    await handle.close();
  }
}

module.exports = (req, res, next) => {
  uploader(req, res, async (err) => {
    try {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          const mb = Math.round(env.upload.maxBytes / 1048576);
          throw new ApiError(413, 'PAYLOAD_TOO_LARGE', `File is larger than ${mb} MB`);
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') throw ApiError.badRequest('Upload one file in the "archive" field');
        throw ApiError.badRequest(err.message);
      }
      if (err) throw err;
      if (!req.file) throw ApiError.badRequest('Please choose a .zip file to upload');

      if (!(await hasZipSignature(req.file.path))) {
        await fs.promises.rm(req.file.path, { force: true });
        throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'The file is not a valid ZIP archive');
      }
      next();
    } catch (error) {
      next(error);
    }
  });
};
