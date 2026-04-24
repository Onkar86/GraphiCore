import api from './api';

/**
 * Upload a file to S3 via pre-signed URL.
 *
 * @param {File}   file   - Browser File object
 * @param {string} folder - S3 folder: 'thumbnails' | 'preview' | 'deliverable' | 'requirement' | 'avatars'
 * @param {function} onProgress - (percent: number) => void
 * @returns {Promise<{ key: string, publicUrl: string }>}
 */
export const uploadToS3 = async (file, folder, onProgress) => {
  // 1. Get pre-signed PUT URL from backend
  const { data } = await api.post('/upload/presigned', {
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    folder,
  });

  const { uploadUrl, key, publicUrl } = data.data;

  // 2. Upload directly to S3 using XHR (for progress tracking)
  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Upload network error')));

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.send(file);
  });

  return { key, publicUrl };
};
