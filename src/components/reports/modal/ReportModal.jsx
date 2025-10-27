import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import './ReportModal.css';

const BACKEND_URL = 'https://harvesttogo.is-great.org/back';

// Import video compression utilities
import { checkVideoCompressionSupport, estimateCompressionRatio } from '../../../utils/videoCompression';
import useLargeVideoMedia from '../../../hooks/useLargeVideoMedia';

// Debug function to help trace media issues
const debugMedia = (media, context) => {
  console.log(`[${context}] Media data:`, media);
  if (Array.isArray(media)) {
    media.forEach((item, index) => {
      console.log(`[${context}] Media              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>Date:</span>
                <span style={{ marginLeft: 8 }}>
                  {report.timestamp ? 
                    new Date(report.timestamp * 1000).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })
                    : report.date_12hr || ''}
                </span>
              </div>`, {
        url: item.media_url,
        type: item.media_type,
        fullPath: item.media_url ? `${BACKEND_URL}/${item.media_url}` : 'No URL'
      });
    });
  }
};

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'cancelled', label: 'Cancelled' }
];

const statusColors = {
  pending: { bg: '#fff3cd', color: '#856404' },
  ongoing: { bg: '#cce5ff', color: '#0066cc' },
  resolved: { bg: '#d4edda', color: '#155724' },
  cancelled: { bg: '#f8d7da', color: '#721c24' }
};

const ReportModal = ({ report, onClose, onStatusUpdate, showToast }) => {
  // Debug information about the report
  console.log('Report modal opened with:', { 
    id: report.id,
    status: report.status, 
    cancellationReason: report.cancellationReason,
    media: report.media,
    date: report.date,
    date_12hr: report.date_12hr,
    created_at: report.created_at,
    timestamp: report.timestamp
  });
  
  const [newStatus, setNewStatus] = useState(report.status);
  const [showCancelReasonInput, setShowCancelReasonInput] = useState(false);
  const [cancelReason, setCancelReason] = useState('');  // Remove default value
  const [lightboxImage, setLightboxImage] = useState(null); // Add state for lightbox
  const [videoLoadingStates, setVideoLoadingStates] = useState({}); // Track video loading
  const [videoCompression, setVideoCompression] = useState({}); // Track compression info
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [touchDistance, setTouchDistance] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [showMobileInstructions, setShowMobileInstructions] = useState(false);
  
  // Detect mobile device on resize
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Handle double tap for zoom
  const handleDoubleTap = (e) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTapTime < DOUBLE_TAP_DELAY) {
      // It's a double tap
      e.preventDefault();
      if (zoomLevel > 1) {
        // If already zoomed in, zoom out
        setZoomLevel(1);
        setPosition({ x: 0, y: 0 });
      } else {
        // Zoom in to the tapped location
        setZoomLevel(2.5);
        // Can add positioning logic here if needed
      }
    }
    setLastTapTime(now);
  };
  const [videoControls, setVideoControls] = useState({ // Enhanced video controls state
    showControls: true,
    bufferProgress: 0,
    playbackRate: 1,
    isFullscreen: false
  });
  
  // Initialize lazy loading for large videos
  const {
    registerVideoRef,
    unregisterVideoRef,
    getVideoState,
    getVideoSize,
    preloadNext,
    forceLoadVideo
  } = useLargeVideoMedia(report.media || []);
  
  // Check video compression support and estimate file sizes
  useEffect(() => {
    if (report.media && Array.isArray(report.media)) {
      const compressionInfo = {};
      report.media.forEach((item, index) => {
        if (item.media_type?.toLowerCase() === 'video') {
          // Estimate potential compression for display purposes
          const estimatedSize = 'Large video file'; // Placeholder - could fetch actual size
          compressionInfo[index] = {
            originalEstimate: estimatedSize,
            compressionSupport: checkVideoCompressionSupport()
          };
        }
      });
      setVideoCompression(compressionInfo);
    }
  }, [report.media]);

  // Add effect to log when showCancelReasonInput changes
  useEffect(() => {
    if (showCancelReasonInput) {
      console.log('Cancellation reason input shown, current value:', cancelReason);
      // Ensure no default value is set
      if (cancelReason === 'Duplicate Report') {
        setCancelReason('');
        console.log('Cleared default "Duplicate Report" from useEffect');
      }
    }
  }, [showCancelReasonInput, cancelReason]);
  
  // Determine if status updates should be disabled
  const isStatusLocked = report.status === 'resolved' || report.status === 'cancelled';
  
  // Define available status options based on current status
  const getAvailableStatusOptions = () => {
    if (isStatusLocked) {
      // Return only the current status if locked
      return statusOptions.filter(option => option.value === report.status);
    } else if (report.status === 'pending') {
      // Pending can go to any status
      return statusOptions;
    } else if (report.status === 'ongoing') {
      // Ongoing can only go to resolved or cancelled
      return statusOptions.filter(option => 
        option.value === 'ongoing' || 
        option.value === 'resolved' || 
        option.value === 'cancelled'
      );
    }
    return statusOptions;
  };

  const handleStatusChange = (e) => {
    const status = e.target.value;
    if (!isStatusLocked) {
      console.log('Status changed to:', status);
      setNewStatus(status);
      
      // Only show the cancellation reason input field when changing to 'cancelled'
      // AND the current status is not already 'cancelled'
      const shouldShowInput = status === 'cancelled' && report.status !== 'cancelled';
      setShowCancelReasonInput(shouldShowInput);
      
      // If changing to cancelled, make sure we clear any pre-existing default value
      if (status === 'cancelled') {
        setCancelReason('');  // Clear any previous value
        console.log('Cleared cancelReason');
      }
    }
  };

  const handleUpdate = () => {
    // If no status change, don't do anything
    if (newStatus === report.status) {
      return;
    }

    // Only require cancellation reason if changing to cancelled status from another status
    if (newStatus === 'cancelled' && report.status !== 'cancelled' && !cancelReason.trim()) {
      alert('Please provide a cancellation reason.');
      return;
    }
    
    // Get the appropriate status color for the toast border
    const getStatusColor = (status) => {
      switch (status.toLowerCase()) {
        case 'pending': return '#ffc107';  // Yellow
        case 'ongoing': return '#0066cc';  // Blue
        case 'resolved': return '#28a745'; // Green
        case 'cancelled': return '#dc3545'; // Red
        default: return '#347928'; // Default green
      }
    };

    // If we're changing status to cancelled, pass the cancellation reason
    // Otherwise, only pass the status (no need for cancellation reason)
    let promise;
    if (newStatus === 'cancelled' && report.status !== 'cancelled') {
      promise = onStatusUpdate(report.id, newStatus, cancelReason);
    } else {
      promise = onStatusUpdate(report.id, newStatus, '');
    }

    // Handle the promise result
    promise.then(success => {
      if (success) {
        const statusLabel = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);
        const toastMsg = `Report status has been changed to ${statusLabel}`;
        
        // Add toast notification for every status change
        if (typeof showToast === 'function') {
          showToast(toastMsg, 'success');
        }
        onClose(); // Close the modal after successful update
      } else {
        if (typeof showToast === 'function') {
          showToast('Failed to update report status', 'error');
        }
      }
      
      console.log('Status update completed:', { 
        reportId: report.id, 
        newStatus, 
        reason: cancelReason,
        success 
      });
    }).catch(error => {
      console.error('Error updating status:', error);
      if (typeof showToast === 'function') {
        showToast('An error occurred while updating the status', 'error');
      }
    });
  };

  // Helper for image
  const renderMedia = () => {
    if (!report.media || !Array.isArray(report.media) || report.media.length === 0) {
      return (
        <div className="no-media-message">
          No media attachments
        </div>
      );
    }

    const normalizeMediaUrl = (url) => {
      if (!url) return null;
      
      // Remove any existing backend URLs and clean the path
      let cleanUrl = url
        .replace('https://harvesttogo.is-great.org/back/', '')
        .replace('http://192.168.1.18/back/', '')
        .replace(/^\/+/g, '') // Remove leading slashes
        .replace(/\/+/g, '/'); // Replace multiple slashes with single slash
      
      // Ensure the URL starts with the correct backend URL
      return `${BACKEND_URL}/${cleanUrl}`;
    };

    return (
      <div className="media-grid">
        {report.media.map((item, index) => {
          const mediaUrl = normalizeMediaUrl(item.media_url);

          return (
            <div 
              key={index} 
              className="media-item"
              onClick={() => {
                console.log('Opening in lightbox:', { mediaUrl, item });
                // Force load video if it's a video type for immediate lightbox viewing
                if (item.media_type?.toLowerCase() === 'video') {
                  forceLoadVideo(index.toString());
                }
                setLightboxImage({ ...item, media_url: mediaUrl });
              }}
            >
              {item.media_type?.toLowerCase() === 'image' ? (
                <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                  <img 
                    src={mediaUrl}
                    alt={`Report media ${index + 1}`}
                    loading="lazy"
                    onError={(e) => {
                      e.target.onerror = null; // Prevent infinite error loop
                      e.target.src = `${BACKEND_URL}/placeholder-image.jpg`;
                    }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  {/* Media type indicator */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      color: 'white',
                      fontSize: '12px',
                      pointerEvents: 'none'
                    }}
                  >
                    IMAGE
                  </div>
                </div>
              ) : item.media_type?.toLowerCase() === 'video' ? (
                <div className="video-container" 
                  style={{ 
                    position: 'relative', 
                    width: '100%', 
                    height: '100%',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '8px',
                    cursor: 'pointer' 
                  }}
                >
                  <video
                    ref={(el) => registerVideoRef(el, index.toString())}
                    src={mediaUrl}
                    controls
                    preload="none"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                    onLoadStart={() => {
                      setVideoLoadingStates(prev => ({ ...prev, [index]: 'loading' }));
                    }}
                    onCanPlay={() => {
                      setVideoLoadingStates(prev => ({ ...prev, [index]: 'ready' }));
                      // Preload next videos for smooth browsing
                      preloadNext(index, 1);
                    }}
                    onError={(e) => {
                      console.error('Video load error:', e);
                      setVideoLoadingStates(prev => ({ ...prev, [index]: 'error' }));
                    }}
                  />
                  {/* Play button overlay */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '50px',
                      height: '50px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '20px',
                      pointerEvents: 'none',
                      boxShadow: '0 0 0 4px rgba(255,255,255,0.4)'
                    }}
                  >
                    ▶
                  </div>
                  {/* Media type indicator */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      color: 'white',
                      fontSize: '12px',
                      pointerEvents: 'none'
                    }}
                  >
                    VIDEO
                  </div>
                  {/* Loading and size indicators */}
                  {(getVideoState(index.toString()) === 'loading' || videoLoadingStates[index] === 'loading') && (
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      background: 'rgba(0,0,0,0.8)',
                      color: 'white',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <div>🎬 Loading large video...</div>
                      {getVideoSize(index.toString()) && (
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>
                          {getVideoSize(index.toString()).estimatedSize}
                        </div>
                      )}
                    </div>
                  )}
                  {/* Video info overlay */}
                  {getVideoSize(index.toString()) && (
                    <div style={{
                      position: 'absolute',
                      bottom: '8px',
                      right: '8px',
                      background: 'rgba(0,0,0,0.7)',
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      pointerEvents: 'none'
                    }}>
                      🎬 {getVideoSize(index.toString()).estimatedSize}
                    </div>
                  )}
                  
                  {/* Play button overlay */}
                  <div className="play-button-overlay">
                    <div className="play-button">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 5V19L19 12L8 5Z" fill="white"/>
                      </svg>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="media-item-error">
                  Unsupported media type: {item.media_type || 'unknown'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    });
  };

return (
  <div className="modal-overlay" style={{ zIndex: 2000 }}>
    {lightboxImage ? (
      <div className="lightbox" onClick={() => setLightboxImage(null)}>
        <div className="lightbox-content">
          <button 
            className="lightbox-close" 
            onClick={(e) => {
              e.stopPropagation();
              setLightboxImage(null);
              setZoomLevel(1);
              setPosition({ x: 0, y: 0 });
            }}
          >
            ✕
          </button>
          <div className="lightbox-media-container" onClick={(e) => e.stopPropagation()}>
            {lightboxImage.media_type?.toLowerCase() === 'image' ? (
              <div 
                className="lightbox-image-container"
                style={{ position: 'relative' }}
                onMouseDown={(e) => {
                  if (zoomLevel > 1) {
                    setIsDragging(true);
                    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
                    e.preventDefault();
                  }
                }}
                onMouseMove={(e) => {
                  if (isDragging && zoomLevel > 1) {
                    setPosition({
                      x: e.clientX - dragStart.x,
                      y: e.clientY - dragStart.y
                    });
                    e.preventDefault();
                  }
                }}
                onMouseUp={() => setIsDragging(false)}
                onMouseLeave={() => setIsDragging(false)}
                onWheel={(e) => {
                  e.preventDefault();
                  if (e.deltaY < 0) {
                    // Zoom in - limit to 5x
                    setZoomLevel(prev => Math.min(5, prev + 0.25));
                  } else {
                    // Zoom out - limit to 1x (original size)
                    setZoomLevel(prev => {
                      const newZoom = Math.max(1, prev - 0.25);
                      if (newZoom === 1) setPosition({ x: 0, y: 0 });
                      return newZoom;
                    });
                  }
                }}
                onTouchStart={(e) => {
                  if (e.touches.length === 2) {
                    // Store the initial distance between two touch points for pinch zoom
                    const touch1 = e.touches[0];
                    const touch2 = e.touches[1];
                    const distance = Math.hypot(
                      touch2.clientX - touch1.clientX,
                      touch2.clientY - touch1.clientY
                    );
                    setTouchDistance(distance);
                  } else if (e.touches.length === 1) {
                    // Check for double tap
                    handleDoubleTap(e);
                    
                    // For panning when zoomed in
                    if (zoomLevel > 1) {
                      setIsDragging(true);
                      setDragStart({
                        x: e.touches[0].clientX - position.x,
                        y: e.touches[0].clientY - position.y
                      });
                    }
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches.length === 2 && touchDistance !== null) {
                    // Handle pinch zoom
                    const touch1 = e.touches[0];
                    const touch2 = e.touches[1];
                    const newDistance = Math.hypot(
                      touch2.clientX - touch1.clientX,
                      touch2.clientY - touch1.clientY
                    );
                    
                    // Calculate zoom change based on pinch
                    const deltaDistance = newDistance - touchDistance;
                    const zoomChange = deltaDistance * 0.01; // Adjust sensitivity
                    
                    // Apply zoom change
                    setZoomLevel(prev => {
                      const newZoom = Math.max(1, Math.min(5, prev + zoomChange));
                      if (newZoom === 1) setPosition({ x: 0, y: 0 });
                      return newZoom;
                    });
                    
                    // Update touch distance for next move
                    setTouchDistance(newDistance);
                  } else if (e.touches.length === 1 && isDragging && zoomLevel > 1) {
                    // Handle single touch panning when zoomed
                    setPosition({
                      x: e.touches[0].clientX - dragStart.x,
                      y: e.touches[0].clientY - dragStart.y
                    });
                    e.preventDefault();
                  }
                }}
                onTouchEnd={() => {
                  setIsDragging(false);
                  setTouchDistance(null);
                }}
              >
                <img 
                  key={lightboxImage.media_url}
                  src={lightboxImage.media_url.startsWith('http') ? lightboxImage.media_url : `${BACKEND_URL}/${lightboxImage.media_url}`}
                  alt="Full size"
                  onLoad={(e) => {
                    console.log('Lightbox image loaded successfully:', lightboxImage.media_url);
                    e.target.style.opacity = '1';
                    e.target.classList.add('loaded');
                    // Reset zoom and position when loading a new image
                    setZoomLevel(1);
                    setPosition({ x: 0, y: 0 });
                    
                    // Show mobile instructions briefly
                    if (isMobile) {
                      setShowMobileInstructions(true);
                      setTimeout(() => setShowMobileInstructions(false), 3000);
                    }
                  }}
                  onError={(e) => {
                    console.error('Failed to load lightbox image:', lightboxImage);
                    e.target.onerror = null;
                    e.target.src = `${BACKEND_URL}/placeholder-image.jpg`;
                  }}
                  style={{
                    maxWidth: zoomLevel === 1 ? '90vw' : 'none',
                    maxHeight: zoomLevel === 1 ? '80vh' : 'none',
                    objectFit: 'contain',
                    transition: zoomLevel === 1 ? 'opacity 0.3s ease-in-out, transform 0.3s ease' : 'none',
                    opacity: '0',
                    transform: `scale(${zoomLevel}) translate(${position.x / zoomLevel}px, ${position.y / zoomLevel}px)`,
                    cursor: zoomLevel > 1 ? 'grab' : 'default'
                  }}
                />
                {showMobileInstructions && isMobile && (
                  <div className="mobile-instruction-overlay">
                    Double-tap to zoom • Pinch to zoom in/out • Drag to pan
                  </div>
                )}
                <div className="lightbox-zoom-controls">
                  <button onClick={() => { setZoomLevel(1); setPosition({ x: 0, y: 0 }); }}>Reset</button>
                  <button onClick={() => setZoomLevel(prev => Math.max(1, prev - 0.25))}>-</button>
                  <span>{Math.round(zoomLevel * 100)}%</span>
                  <button onClick={() => setZoomLevel(prev => Math.min(5, prev + 0.25))}>+</button>
                  {isMobile && (
                    <button 
                      onClick={() => {
                        if (zoomLevel > 1) {
                          setZoomLevel(1);
                          setPosition({ x: 0, y: 0 });
                        } else {
                          setZoomLevel(2.5); // Default zoom level for double-tap
                        }
                      }}
                      style={{ fontSize: '14px', width: 'auto', padding: '5px 10px' }}
                    >
                      {zoomLevel > 1 ? 'Fit' : 'Zoom'}
                    </button>
                  )}
                </div>
              </div>
            ) : lightboxImage.media_type?.toLowerCase() === 'video' ? (
              <div className="lightbox-video-container" style={{ position: 'relative', maxWidth: '90vw', maxHeight: '80vh' }}>
                <video 
                  src={lightboxImage.media_url.startsWith('http') ? lightboxImage.media_url : `${BACKEND_URL}/${lightboxImage.media_url}`}
                  controls
                  preload="auto"
                  autoPlay={false}
                  controlsList="nodownload"
                  style={{
                    width: 'auto',
                    height: 'auto',
                    minWidth: '50%',
                    maxWidth: '95vw',
                    maxHeight: '85vh',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)'
                  }}
                  onLoadStart={(e) => {
                    console.log('📹 Large video loading started:', lightboxImage.media_url);
                  }}
                  onCanPlay={(e) => {
                    console.log('✅ Video ready to play - Large file streaming enabled');
                  }}
                  onProgress={(e) => {
                    const video = e.target;
                    if (video.buffered.length > 0) {
                      const bufferedEnd = video.buffered.end(video.buffered.length - 1);
                      const duration = video.duration;
                      if (duration > 0) {
                        const bufferPercent = (bufferedEnd / duration) * 100;
                        // Update buffer progress for display
                        setVideoControls(prev => ({ ...prev, bufferProgress: bufferPercent }));
                        if (bufferPercent % 10 < 1) { // Log every 10%
                          console.log(`🔄 Large video buffer: ${bufferPercent.toFixed(1)}%`);
                        }
                      }
                    }
                  }}
                  onError={(e) => {
                    console.error('❌ Large video playback error:', e);
                  }}
                >
                  Your browser does not support the video tag.
                </video>
                {/* Enhanced video info overlay for large files up to 500MB */}
                {/* Video controls toolbar */}
                <div className="video-controls-toolbar">
                  <button 
                    onClick={() => {
                      const videoElement = document.querySelector('.lightbox-video-container video');
                      if (videoElement) {
                        if (videoElement.paused) {
                          videoElement.play();
                        } else {
                          videoElement.pause();
                        }
                      }
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8 5V19L19 12L8 5Z" fill="white"/>
                    </svg>
                    Play/Pause
                  </button>
                  
                  <button 
                    onClick={() => {
                      const videoElement = document.querySelector('.lightbox-video-container video');
                      if (videoElement) {
                        videoElement.currentTime = 0;
                      }
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill="white"/>
                    </svg>
                    Restart
                  </button>
                  
                  <button 
                    onClick={() => {
                      const videoElement = document.querySelector('.lightbox-video-container video');
                      if (videoElement) {
                        if (videoElement.requestFullscreen) {
                          videoElement.requestFullscreen();
                        } else if (videoElement.webkitRequestFullscreen) {
                          videoElement.webkitRequestFullscreen();
                        } else if (videoElement.msRequestFullscreen) {
                          videoElement.msRequestFullscreen();
                        }
                      }
                    }}
                  >
                    <span style={{ fontSize: '16px' }}>⛶</span> 
                    Fullscreen
                  </button>
                </div>
                
                {/* Show mobile instructions for video */}
                {isMobile && showMobileInstructions && (
                  <div className="mobile-instruction-overlay" style={{ bottom: '140px' }}>
                    Tap for controls • Double-tap for fullscreen
                  </div>
                )}
                <div style={{
                  position: 'absolute',
                  top: '10px',
                  left: '10px',
                  background: 'rgba(0,0,0,0.8)',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  pointerEvents: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  maxWidth: '200px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🎬</span>
                    <span>Large Video Support</span>
                  </div>
                  <div style={{ fontSize: '11px', opacity: 0.8 }}>
                    📊 Buffer: {videoControls.bufferProgress.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '11px', opacity: 0.8 }}>
                    ⚡ Up to 500MB • Streaming optimized
                  </div>
                </div>
                
                {/* Video playback controls info */}
                <div style={{
                  position: 'absolute',
                  bottom: '60px',
                  left: '10px',
                  background: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  pointerEvents: 'none',
                  opacity: 0.9
                }}>
                  🎮 Right-click for quality options • Space to play/pause
                </div>
                
                {/* Video playback controls info */}
                <div style={{
                  position: 'absolute',
                  bottom: '60px',
                  left: '10px',
                  background: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  pointerEvents: 'none',
                  opacity: 0.9
                }}>
                  🎮 Right-click for quality options • Space to play/pause
                </div>
              </div>
            ) : (
              <div className="media-item-error">
                Unsupported media type: {lightboxImage.media_type || 'unknown'}
              </div>
            )}
          </div>
        </div>
      </div>
    ) : (
      <div
      className="user-details-modal-content"
      style={{
        position: 'relative',
        maxWidth: 800,
        width: '100%',
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        padding: 0,
        overflow: 'hidden',
        background: '#fff',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Close button in upper right */}
      <button
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          background: 'transparent',
          border: 'none',
          fontSize: '1.5rem',
          cursor: 'pointer',
          color: '#fff', // Set the color to white
          zIndex: 2,
          transition: 'background 0.2s, color 0.2s',
          borderRadius: '20%',
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        aria-label="Close"
        onClick={onClose}
        onMouseDown={e => e.currentTarget.style.background = '#e0e0e0'}
        onMouseUp={e => e.currentTarget.style.background = 'rgba(0,0,0,0.15)'}
        onMouseLeave={e => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = '#fff'; // Ensure color remains white
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = '#e81123';
          e.currentTarget.style.color = '#fff'; // Ensure color remains white
        }}
      >
        &#10005;
      </button>
      <div className="modal-header">
        <h2 className="modal-title">
          <i className="fas fa-file-alt" style={{ marginRight: 8 }}></i>
          Report Details
        </h2>
      </div>
      <div
        style={{
          padding: '1rem 2rem',
          background: '#fff',
          flex: '1 1 auto',
          overflowY: 'auto',
          overflowX: 'hidden'
        }}
      >
        <h2
          className="filter-modal-title"
          style={{
            marginTop: 0,
            marginBottom: 16,
            color: '#347928',
            fontWeight: 600,
            fontSize: '1.1rem',
          }}
        >
          Report Details
        </h2>
        <div
          style={{
            display: 'flex',
            gap: 32,
            alignItems: 'flex-start',
            flexWrap: 'wrap'
          }}
        >
          {/* Left column: details */}
          <div style={{ flex: '1 1 260px', minWidth: 220 }}>
            <div style={{ marginBottom: 18, display: 'grid', rowGap: 10 }}>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>ID:</span>
                <span style={{ marginLeft: 8, fontWeight: 600 }}>
                  #{report.id}
                </span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>
                  Reported By:
                </span>
                <span style={{ marginLeft: 8 }}>{report.reportedBy}</span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>Type:</span>
                <span style={{ marginLeft: 8 }}>{report.type}</span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>
                  Barangay:
                </span>
                <span style={{ marginLeft: 8 }}>{report.barangay}</span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>Date:</span>
                <span style={{ marginLeft: 8 }}>
                  {report.timestamp ? 
                    new Date(report.timestamp * 1000).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    }).split(',').map(part => part.trim()).join(', ')
                    : report.date_12hr || ''}
                </span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>
                  Status:
                </span>
                <span
                  className="status-badge"
                  style={{
                    marginLeft: 8,
                    background: statusColors[report.status]?.bg,
                    color: statusColors[report.status]?.color,
                    padding: '0.3em 1em',
                    borderRadius: 16,
                    fontWeight: 600,
                    fontSize: 13,
                    textTransform: 'capitalize'
                  }}
                >
                  {report.status}
                </span>
              </div>
              <div>
                <span style={{ fontWeight: 500, color: '#64748b' }}>
                  Description:
                </span>
                <span style={{ marginLeft: 8 }}>
                  {report.description || report.remarks}
                </span>
              </div>
              {report.status === 'cancelled' && report.cancellationReason && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid #e2e8f0'
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      color: '#dc3545',
                      marginBottom: 4
                    }}
                  >
                    Cancellation Reason:
                  </div>
                  <div style={{ color: '#dc3545' }}>
                    {report.cancellationReason}
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Right column: media */}
          <div
            style={{
              flex: '1 1 320px',
              minWidth: 220,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start'
            }}
          >
            {/* Debug info - hidden by default */}
            {false && process.env.NODE_ENV !== 'production' && (
              <div
                style={{
                  color: '#888',
                  fontSize: 12,
                  marginBottom: 8,
                  textAlign: 'left',
                  width: '100%',
                  padding: '8px',
                  background: '#f5f5f5',
                  borderRadius: '4px'
                }}
              >
                <div>
                  <b>Image:</b> {String(report.image)}
                </div>
                <div>
                  <b>Media Type:</b>{' '}
                  {Array.isArray(report.media) ? 'Array' : typeof report.media}
                </div>
                <div>
                  <b>Media Length:</b>{' '}
                  {Array.isArray(report.media) ? report.media.length : 'N/A'}
                </div>
                {Array.isArray(report.media) && report.media.length > 0 && (
                  <div>
                    <b>Media[0]:</b>{' '}
                    {typeof report.media[0] === 'object'
                      ? JSON.stringify(report.media[0])
                      : String(report.media[0])}
                  </div>
                )}
              </div>
            )}
            {renderMedia()}
          </div>
        </div>
      </div>
      {/* Bottom: Change Status and Actions */}
      <div
        className="modal-actions"
        style={{
          borderTop: '1px solid #e2e8f0',
          padding: '1.5rem 2rem',
          background: '#fff',
          flexShrink: 0
        }}
      >
        {/* Cancellation reason textarea - Moved above the buttons */}
        {showCancelReasonInput && (
          <div style={{ 
            marginBottom: '20px',
            padding: '16px',
            borderRadius: '8px',
            border: '1px solid #ffcdd2',
            background: '#fff5f5',
            width: '100%' // Ensure container takes full width
          }}>
            <label 
              style={{ 
                display: 'block', 
                marginBottom: '8px',
                color: '#dc3545',
                fontWeight: 600,
                fontSize: '14px'
              }}
            >
              Please provide a reason for cancellation:
            </label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              style={{
                width: '100%',
                borderRadius: '6px',
                border: '1px solid #e2e8f0',
                padding: '12px',
                fontSize: '14px',
                resize: 'vertical',
                maxHeight: '150px',
                minHeight: '80px',
                background: '#fff',
                fontFamily: 'inherit',
                lineHeight: '1.5',
                boxSizing: 'border-box', // Add this to include padding in width calculation
                display: 'block' // Ensure textarea is block-level
              }}
              placeholder="Enter the reason for cancellation..."
            />
          </div>
        )}

        {/* Status cannot be changed text */}
        {isStatusLocked && (
          <div style={{
            color: '#6c757d',
            fontSize: '14px',
            fontStyle: 'italic',
            marginBottom: '16px'
          }}>
            Status cannot be changed
          </div>
        )}

        {/* Action buttons container */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'flex-end', 
          gap: '16px',
          alignItems: 'center'
        }}>
          {/* Status dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <select
              value={newStatus}
              onChange={handleStatusChange}
              disabled={isStatusLocked}
              style={{
                padding: '0.7em 1.5em',
                borderRadius: 8,
                border: '2px solid #347928',
                fontSize: '15px',
                fontWeight: 500,
                cursor: isStatusLocked ? 'not-allowed' : 'pointer',
                opacity: isStatusLocked ? 0.7 : 1,
                background: '#fff',
                minWidth: '150px',
                boxShadow: '0 2px 4px rgba(52, 121, 40, 0.1)',
                transition: 'all 0.2s ease',
                outline: 'none'
              }}
            >
              {getAvailableStatusOptions().map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            className="filter-btn secondary"
            style={{
              background: '#e2e8f0',
              color: '#1e293b',
              border: 'none',
              borderRadius: 8,
              padding: '0.7em 1.5em',
              fontWeight: 600,
              fontSize: 15,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onClick={onClose}
          >
            Close
          </button>
          <button
            className="filter-btn primary"
            style={{
              background: isStatusLocked ? '#a0aec0' : '#347928',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '0.7em 1.5em',
              fontWeight: 600,
              fontSize: 15,
              cursor: isStatusLocked ? 'not-allowed' : 'pointer',
              opacity: isStatusLocked ? 0.7 : 1,
              transition: 'all 0.2s ease'
            }}
            onClick={handleUpdate}
            disabled={isStatusLocked}
          >
            {isStatusLocked ? 'Status Locked' : 'Update Status'}
          </button>
        </div>
      </div>
    </div>
    )}
  </div>
  );

};

ReportModal.propTypes = {
  report: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onStatusUpdate: PropTypes.func.isRequired,
  showToast: PropTypes.func,
  closeModal: PropTypes.func
};

export default ReportModal;
