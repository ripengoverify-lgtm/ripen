// Utility for uploading large files in chunks
export class ChunkedUploader {
  constructor(file, options = {}) {
    this.file = file;
    this.chunkSize = options.chunkSize || 5 * 1024 * 1024; // 5MB chunks
    this.totalChunks = Math.ceil(file.size / this.chunkSize);
    this.uploadedChunks = 0;
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});
  }

  async upload(uploadUrl) {
    try {
      // Initialize upload session
      const sessionResponse = await fetch(uploadUrl + '/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: this.file.name,
          filesize: this.file.size,
          totalChunks: this.totalChunks,
          mimeType: this.file.type
        })
      });

      const { uploadId } = await sessionResponse.json();

      // Upload chunks sequentially
      for (let chunkIndex = 0; chunkIndex < this.totalChunks; chunkIndex++) {
        await this.uploadChunk(uploadUrl, uploadId, chunkIndex);
      }

      // Finalize upload
      const finalizeResponse = await fetch(uploadUrl + '/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId })
      });

      const result = await finalizeResponse.json();
      this.onComplete(result);
      return result;

    } catch (error) {
      this.onError(error);
      throw error;
    }
  }

  async uploadChunk(uploadUrl, uploadId, chunkIndex) {
    const start = chunkIndex * this.chunkSize;
    const end = Math.min(start + this.chunkSize, this.file.size);
    const chunk = this.file.slice(start, end);

    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('uploadId', uploadId);
    formData.append('chunkIndex', chunkIndex);
    formData.append('totalChunks', this.totalChunks);

    const response = await fetch(uploadUrl + '/chunk', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Chunk upload failed: ${response.statusText}`);
    }

    this.uploadedChunks++;
    const progress = (this.uploadedChunks / this.totalChunks) * 100;
    this.onProgress(progress, chunkIndex + 1, this.totalChunks);
  }
}

// Usage example:
// const uploader = new ChunkedUploader(file, {
//   onProgress: (progress, currentChunk, totalChunks) => {
//     console.log(`Upload progress: ${progress}% (${currentChunk}/${totalChunks})`);
//   },
//   onComplete: (result) => {
//     console.log('Upload completed:', result);
//   },
//   onError: (error) => {
//     console.error('Upload failed:', error);
//   }
// });
// 
// uploader.upload('/api/upload/chunked');