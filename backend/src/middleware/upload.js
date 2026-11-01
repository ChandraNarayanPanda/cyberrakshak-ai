const multer = require('multer');

const MAX_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5, fieldSize: 1024 },
}).single('image');

// Look at the first bytes of the file, not the name or the type the browser claims.
function sniff(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function handleUpload(req, res, next) {
  upload(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'The image is larger than 5 MB. Please use a smaller photo or screenshot.' });
      }
      return res.status(400).json({ error: 'The upload could not be read. Please choose a PNG, JPEG or WEBP image.' });
    }
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({ error: 'Please choose an image that contains a QR code.' });
    }
    const type = sniff(req.file.buffer);
    if (!type) {
      return res.status(415).json({ error: 'Only PNG, JPEG or WEBP images are supported.' });
    }
    req.file.detectedType = type;
    return next();
  });
}

module.exports = { handleUpload, sniff };
