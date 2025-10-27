// Fallback video compression utilities for better browser compatibility
export class VideoCompressor {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
  }

  // Simple frame extraction and re-encoding
  async compressVideoFallback(file, options = {}) {
    const {
      maxWidth = 1280,
      maxHeight = 720,
      quality = 0.7,
      frameRate = 24,
      onProgress = () => {}
    } = options;

    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      video.src = URL.createObjectURL(file);
      video.muted = true;
      
      video.onloadedmetadata = () => {
        // Calculate dimensions
        const aspectRatio = video.videoWidth / video.videoHeight;
        let width = Math.min(video.videoWidth, maxWidth);
        let height = Math.min(video.videoHeight, maxHeight);
        
        if (width / height > aspectRatio) {
          width = height * aspectRatio;
        } else {
          height = width / aspectRatio;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const frames = [];
        const duration = video.duration;
        const frameInterval = 1 / frameRate;
        let currentTime = 0;
        
        const captureFrame = () => {
          if (currentTime >= duration) {
            // Convert frames to video blob using available APIs
            this.createVideoFromFrames(frames, frameRate, canvas.width, canvas.height)
              .then(resolve)
              .catch(reject);
            return;
          }
          
          video.currentTime = currentTime;
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, width, height);
            const frameData = canvas.toDataURL('image/jpeg', quality);
            frames.push(frameData);
            
            const progress = (currentTime / duration) * 100;
            onProgress(progress);
            
            currentTime += frameInterval;
            setTimeout(captureFrame, 16); // ~60fps processing
          };
        };
        
        captureFrame();
      };
      
      video.onerror = () => reject(new Error('Video loading failed'));
    });
  }

  // Create video from frame data (requires additional libraries for full implementation)
  async createVideoFromFrames(frames, frameRate, width, height) {
    // This is a simplified version - in a real implementation,
    // you'd use libraries like FFmpeg.js or similar
    
    // For now, return a simple data structure that could be processed server-side
    const videoData = {
      frames,
      frameRate,
      width,
      height,
      format: 'frame_sequence'
    };
    
    const blob = new Blob([JSON.stringify(videoData)], { type: 'application/json' });
    return new File([blob], 'compressed_video_data.json', { type: 'application/json' });
  }

  // Estimate compression ratio based on file properties
  static estimateCompressionRatio(file) {
    const sizeMB = file.size / (1024 * 1024);
    
    if (sizeMB > 200) return 0.1; // 90% reduction
    if (sizeMB > 100) return 0.2; // 80% reduction
    if (sizeMB > 50) return 0.3;  // 70% reduction
    return 0.5; // 50% reduction for smaller files
  }

  // Check browser capabilities
  static checkBrowserSupport() {
    const support = {
      mediaRecorder: typeof MediaRecorder !== 'undefined',
      webm: MediaRecorder?.isTypeSupported?.('video/webm'),
      mp4: MediaRecorder?.isTypeSupported?.('video/mp4'),
      canvas: typeof HTMLCanvasElement !== 'undefined',
      webWorkers: typeof Worker !== 'undefined'
    };
    
    support.basicCompression = support.mediaRecorder && (support.webm || support.mp4);
    support.advancedCompression = support.basicCompression && support.canvas;
    
    return support;
  }
}

// Export utility functions
export const checkVideoCompressionSupport = VideoCompressor.checkBrowserSupport;
export const estimateCompressionRatio = VideoCompressor.estimateCompressionRatio;