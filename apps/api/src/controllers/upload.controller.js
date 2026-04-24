const { v4: uuidv4 } = require('uuid');
const { getPresignedPutUrl } = require('../services/s3.service');

// Allowed MIME types per folder
const ALLOWED_TYPES = {
  thumbnails: ['image/jpeg', 'image/png', 'image/webp'],
  preview:    ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  deliverable:['application/zip', 'application/pdf', 'image/jpeg', 'image/png',
               'application/illustrator', 'application/postscript',
               'application/vnd.ms-powerpoint',
               'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  requirement:['application/pdf', 'image/jpeg', 'image/png', 'text/plain',
               'application/msword',
               'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  avatars:    ['image/jpeg', 'image/png', 'image/webp'],
};

const MAX_SIZE_MB = {
  thumbnails:  5,
  preview:     10,
  deliverable: 200,
  requirement: 20,
  avatars:     2,
};

/**
 * POST /api/upload/presigned
 * Body: { fileName, fileType, folder, fileSize }
 * Returns: { uploadUrl, key, publicUrl }
 */
const getPresignedUrl = async (req, res) => {
  const { fileName, fileType, folder, fileSize } = req.body;

  if (!fileName || !fileType || !folder) {
    return res.status(400).json({ success: false, message: 'fileName, fileType, folder are required.' });
  }

  const allowed = ALLOWED_TYPES[folder];
  if (!allowed) {
    return res.status(400).json({ success: false, message: `Invalid folder: ${folder}` });
  }
  if (!allowed.includes(fileType)) {
    return res.status(400).json({ success: false, message: `File type ${fileType} is not allowed in ${folder}.` });
  }

  const maxBytes = (MAX_SIZE_MB[folder] || 10) * 1024 * 1024;
  if (fileSize && fileSize > maxBytes) {
    return res.status(400).json({
      success: false,
      message: `File exceeds max size of ${MAX_SIZE_MB[folder]}MB for ${folder}.`,
    });
  }

  // Build unique S3 key: folder/userId/uuid-filename
  const ext = fileName.split('.').pop();
  const key = `${folder}/${req.user.id}/${uuidv4()}.${ext}`;

  const uploadUrl = await getPresignedPutUrl(key, fileType, 900);
  const publicUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

  return res.json({
    success: true,
    data: { uploadUrl, key, publicUrl },
  });
};

module.exports = { getPresignedUrl };
