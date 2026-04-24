const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { s3Client, BUCKET } = require('../config/s3');

/**
 * Generate a pre-signed PUT URL so the client can upload directly to S3.
 * @param {string} key    - S3 object key (path inside bucket)
 * @param {string} contentType - MIME type of the file
 * @param {number} expiresIn   - URL validity in seconds (default 15 min)
 */
const getPresignedPutUrl = async (key, contentType, expiresIn = 900) => {
  const command = new PutObjectCommand({
    Bucket:      BUCKET,
    Key:         key,
    ContentType: contentType,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Generate a pre-signed GET URL for secure, time-limited downloads.
 * @param {string} key       - S3 object key
 * @param {number} expiresIn - URL validity in seconds (default 5 min)
 */
const getPresignedGetUrl = async (key, expiresIn = 300) => {
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key:    key,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Delete an object from S3.
 */
const deleteObject = async (key) => {
  const command = new DeleteObjectCommand({ Bucket: BUCKET, Key: key });
  return s3Client.send(command);
};

/**
 * Build a public S3 URL (for public-read objects like thumbnails).
 */
const getPublicUrl = (key) =>
  `https://${BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

module.exports = { getPresignedPutUrl, getPresignedGetUrl, deleteObject, getPublicUrl };
