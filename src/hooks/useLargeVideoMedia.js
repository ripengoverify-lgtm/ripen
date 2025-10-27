import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for managing large video media with lazy loading and performance optimization
 * Supports videos up to 500MB with intelligent loading strategies
 */
export const useLargeVideoMedia = (mediaItems = []) => {
  const [loadedVideos, setLoadedVideos] = useState(new Set());
  const [loadingVideos, setLoadingVideos] = useState(new Set());
  const [errorVideos, setErrorVideos] = useState(new Set());
  const [videoSizes, setVideoSizes] = useState({});
  const observerRef = useRef(null);
  const videoRefs = useRef({});

  // Initialize Intersection Observer for lazy loading
  useEffect(() => {
    if (!observerRef.current) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const videoId = entry.target.dataset.videoId;
              if (videoId && !loadedVideos.has(videoId) && !loadingVideos.has(videoId)) {
                loadVideo(videoId);
              }
            }
          });
        },
        {
          rootMargin: '50px', // Start loading when video is 50px away from viewport
          threshold: 0.1
        }
      );
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadedVideos, loadingVideos]);

  // Register video element for lazy loading
  const registerVideoRef = useCallback((element, videoId) => {
    if (element && videoId) {
      videoRefs.current[videoId] = element;
      element.dataset.videoId = videoId;
      
      if (observerRef.current) {
        observerRef.current.observe(element);
      }
    }
  }, []);

  // Unregister video element
  const unregisterVideoRef = useCallback((videoId) => {
    const element = videoRefs.current[videoId];
    if (element && observerRef.current) {
      observerRef.current.unobserve(element);
      delete videoRefs.current[videoId];
    }
  }, []);

  // Load video with size estimation
  const loadVideo = useCallback(async (videoId) => {
    if (loadingVideos.has(videoId) || loadedVideos.has(videoId)) {
      return;
    }

    setLoadingVideos(prev => new Set([...prev, videoId]));

    try {
      const mediaItem = mediaItems.find((_, index) => index.toString() === videoId);
      if (!mediaItem) {
        throw new Error('Media item not found');
      }

      // Estimate video size and quality
      const sizeInfo = await estimateVideoSize(mediaItem.media_url);
      setVideoSizes(prev => ({
        ...prev,
        [videoId]: sizeInfo
      }));

      setLoadedVideos(prev => new Set([...prev, videoId]));
      setLoadingVideos(prev => {
        const newSet = new Set(prev);
        newSet.delete(videoId);
        return newSet;
      });
    } catch (error) {
      console.error(`Failed to load video ${videoId}:`, error);
      setErrorVideos(prev => new Set([...prev, videoId]));
      setLoadingVideos(prev => {
        const newSet = new Set(prev);
        newSet.delete(videoId);
        return newSet;
      });
    }
  }, [mediaItems, loadingVideos, loadedVideos]);

  // Estimate video size and quality info
  const estimateVideoSize = async (videoUrl) => {
    try {
      // Try to get video metadata without fully loading
      const video = document.createElement('video');
      video.src = videoUrl;
      video.preload = 'metadata';

      return new Promise((resolve) => {
        video.addEventListener('loadedmetadata', () => {
          const size = {
            duration: video.duration,
            width: video.videoWidth,
            height: video.videoHeight,
            aspectRatio: video.videoWidth / video.videoHeight,
            estimatedSize: estimateFileSize(video.duration, video.videoWidth, video.videoHeight)
          };
          resolve(size);
        });

        video.addEventListener('error', () => {
          resolve({
            duration: 0,
            width: 0,
            height: 0,
            aspectRatio: 16/9, // fallback
            estimatedSize: 'Unknown'
          });
        });

        // Timeout after 5 seconds
        setTimeout(() => {
          resolve({
            duration: 0,
            width: 0,
            height: 0,
            aspectRatio: 16/9,
            estimatedSize: 'Large Video'
          });
        }, 5000);
      });
    } catch (error) {
      return {
        duration: 0,
        width: 0,
        height: 0,
        aspectRatio: 16/9,
        estimatedSize: 'Unknown'
      };
    }
  };

  // Estimate file size based on video properties
  const estimateFileSize = (duration, width, height) => {
    if (!duration || !width || !height) return 'Unknown';
    
    // Rough estimation based on resolution and duration
    const pixels = width * height;
    const quality = pixels > 1920 * 1080 ? 'HD' : pixels > 1280 * 720 ? 'HD' : 'SD';
    const bitrate = pixels > 1920 * 1080 ? 8000000 : pixels > 1280 * 720 ? 4000000 : 2000000; // bits per second
    const estimatedBytes = (bitrate * duration) / 8; // Convert to bytes
    const estimatedMB = estimatedBytes / (1024 * 1024);
    
    if (estimatedMB > 100) {
      return `~${Math.round(estimatedMB)}MB (${quality})`;
    } else {
      return `~${Math.round(estimatedMB)}MB (${quality})`;
    }
  };

  // Preload next videos in sequence
  const preloadNext = useCallback((currentIndex, count = 2) => {
    for (let i = 1; i <= count; i++) {
      const nextIndex = currentIndex + i;
      if (nextIndex < mediaItems.length) {
        const nextVideoId = nextIndex.toString();
        const nextItem = mediaItems[nextIndex];
        if (nextItem?.media_type?.toLowerCase() === 'video' && !loadedVideos.has(nextVideoId)) {
          setTimeout(() => loadVideo(nextVideoId), i * 1000); // Stagger loading
        }
      }
    }
  }, [mediaItems, loadedVideos, loadVideo]);

  // Get video loading state
  const getVideoState = useCallback((videoId) => {
    if (errorVideos.has(videoId)) return 'error';
    if (loadingVideos.has(videoId)) return 'loading';
    if (loadedVideos.has(videoId)) return 'loaded';
    return 'unloaded';
  }, [loadedVideos, loadingVideos, errorVideos]);

  // Get video size info
  const getVideoSize = useCallback((videoId) => {
    return videoSizes[videoId] || null;
  }, [videoSizes]);

  // Force load video (for lightbox or user interaction)
  const forceLoadVideo = useCallback((videoId) => {
    if (!loadedVideos.has(videoId) && !loadingVideos.has(videoId)) {
      loadVideo(videoId);
    }
  }, [loadVideo, loadedVideos, loadingVideos]);

  return {
    registerVideoRef,
    unregisterVideoRef,
    getVideoState,
    getVideoSize,
    preloadNext,
    forceLoadVideo,
    loadedVideos: Array.from(loadedVideos),
    loadingVideos: Array.from(loadingVideos),
    errorVideos: Array.from(errorVideos)
  };
};

export default useLargeVideoMedia;