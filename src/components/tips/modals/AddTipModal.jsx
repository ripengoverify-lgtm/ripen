import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import '../../../styles/AddTipModal.css';

const AddTipModal = ({ show, onClose, categories, onSuccess, editTipData }) => {
  // Form and content state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    link: '',
    selectedCategories: [],
    mediaFiles: []
  });

  // Status and error state
  const [fileErrors, setFileErrors] = useState([]);
  const [isDraft, setIsDraft] = useState(false);
  const [editingIsDraft, setEditingIsDraft] = useState(false);
  
  // Media handling state
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState({});
  const [existingMedia, setExistingMedia] = useState([]);
  const [mediaToDelete, setMediaToDelete] = useState([]);
  const [originalMedia, setOriginalMedia] = useState([]);

  useEffect(() => {
    if (editTipData) {
      setFormData({
        title: editTipData.title || '',
        content: editTipData.description || editTipData.content || '',
        link: editTipData.link || '',
        selectedCategories: Array.isArray(editTipData.categories)
          ? editTipData.categories
          : (editTipData.category || '').split(',').map(c => c.trim()),
        mediaFiles: []
      });
      setIsDraft(editTipData.is_draft === '1' || editTipData.status === 'draft');
      setEditingIsDraft(editTipData.is_draft === '1' || editTipData.status === 'draft');
      
      // Load existing media files with debugging
      if (editTipData.media && Array.isArray(editTipData.media)) {
        console.log('🔍 Loading existing media:', editTipData.media);
        setExistingMedia(editTipData.media);
        // Store the original media for restoration on cancel
        setOriginalMedia(editTipData.media);
      } else {
        console.log('🔍 No existing media found');
        setExistingMedia([]);
      }
      setMediaToDelete([]);
    } else {
      setFormData({
        title: '',
        content: '',
        link: '',
        selectedCategories: [],
        mediaFiles: []
      });
      setIsDraft(false);
      setEditingIsDraft(false);
      setExistingMedia([]);
      setMediaToDelete([]);
    }
  }, [editTipData]);

  if (!show) return null;

  // Validate file type and size
  const validateFile = (file) => {
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/avi', 
      'video/mov', 'video/wmv', 'video/flv', 'video/webm', 'video/mkv'
    ];
    const maxImageSize = 10 * 1024 * 1024; // 10MB for images
    const maxVideoSize = 500 * 1024 * 1024; // 500MB for videos
    
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      return false;
    }
    
    // Different size limits for images vs videos
    if (file.type.startsWith('image/')) {
      return file.size <= maxImageSize;
    } else if (file.type.startsWith('video/')) {
      return file.size <= maxVideoSize;
    }
    
    return false;
  };

  // Advanced video compression with adaptive quality settings
  const compressVideo = (file, fileName) => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = URL.createObjectURL(file);
      
      video.onloadedmetadata = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Adaptive resolution based on original file size and dimensions
        const fileSizeMB = file.size / (1024 * 1024);
        let maxWidth, maxHeight, targetFPS, targetBitrate;
        
        if (fileSizeMB > 200) {
          // Very large files: aggressive compression
          maxWidth = 1280;
          maxHeight = 720;
          targetFPS = 24;
          targetBitrate = 1000000; // 1 Mbps
        } else if (fileSizeMB > 100) {
          // Large files: moderate compression
          maxWidth = 1920;
          maxHeight = 1080;
          targetFPS = 30;
          targetBitrate = 1500000; // 1.5 Mbps
        } else {
          // Smaller files: light compression
          maxWidth = Math.min(video.videoWidth, 1920);
          maxHeight = Math.min(video.videoHeight, 1080);
          targetFPS = 30;
          targetBitrate = 2000000; // 2 Mbps
        }
        
        // Calculate target dimensions maintaining aspect ratio
        const aspectRatio = video.videoWidth / video.videoHeight;
        let targetWidth = Math.min(video.videoWidth, maxWidth);
        let targetHeight = Math.min(video.videoHeight, maxHeight);
        
        if (targetWidth / targetHeight > aspectRatio) {
          targetWidth = targetHeight * aspectRatio;
        } else {
          targetHeight = targetWidth / aspectRatio;
        }
        
        canvas.width = Math.round(targetWidth);
        canvas.height = Math.round(targetHeight);
        
        // Try different codec options for better browser support
        const codecOptions = [
          { mimeType: 'video/webm;codecs=vp9', extension: '.webm' },
          { mimeType: 'video/webm;codecs=vp8', extension: '.webm' },
          { mimeType: 'video/mp4;codecs=h264', extension: '.mp4' },
          { mimeType: 'video/webm', extension: '.webm' }
        ];
        
        let selectedCodec = null;
        for (const codec of codecOptions) {
          if (MediaRecorder.isTypeSupported(codec.mimeType)) {
            selectedCodec = codec;
            break;
          }
        }
        
        if (!selectedCodec) {
          // If no compression supported, return original file
          resolve(file);
          return;
        }
        
        try {
          const stream = canvas.captureStream(targetFPS);
          const mediaRecorder = new MediaRecorder(stream, {
            mimeType: selectedCodec.mimeType,
            videoBitsPerSecond: targetBitrate
          });
          
          const chunks = [];
          let progress = 0;
          let frameCount = 0;
          const totalFrames = Math.ceil(video.duration * targetFPS);
          
          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              chunks.push(event.data);
            }
          };
          
          mediaRecorder.onstop = () => {
            try {
              const compressedBlob = new Blob(chunks, { type: selectedCodec.mimeType });
              const compressedFile = new File([compressedBlob], 
                fileName.replace(/\.[^/.]+$/, selectedCodec.extension), 
                { type: selectedCodec.mimeType }
              );
              setCompressionProgress(prev => ({ ...prev, [fileName]: 100 }));
              URL.revokeObjectURL(video.src);
              resolve(compressedFile);
            } catch (error) {
              reject(new Error('Failed to create compressed file: ' + error.message));
            }
          };
          
          mediaRecorder.onerror = (event) => {
            reject(new Error('MediaRecorder error: ' + event.error));
          };
          
          // Start recording
          mediaRecorder.start(1000); // Collect data every second
          video.currentTime = 0;
          video.play();
          
          // Enhanced frame drawing with better progress tracking
          const drawFrame = () => {
            if (!video.ended && !video.paused && video.readyState >= 2) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              frameCount++;
              
              const currentProgress = Math.min(Math.round((frameCount / totalFrames) * 100), 99);
              if (currentProgress !== progress && currentProgress > progress) {
                progress = currentProgress;
                setCompressionProgress(prev => ({ ...prev, [fileName]: progress }));
              }
              
              if (!video.ended) {
                requestAnimationFrame(drawFrame);
              }
            }
            
            if (video.ended) {
              setTimeout(() => {
                if (mediaRecorder.state !== 'inactive') {
                  mediaRecorder.stop();
                }
              }, 500);
            }
          };
          
          video.addEventListener('play', drawFrame);
          video.addEventListener('ended', () => {
            setTimeout(() => {
              if (mediaRecorder.state !== 'inactive') {
                mediaRecorder.stop();
              }
            }, 1000);
          });
          
          // Timeout fallback
          setTimeout(() => {
            if (mediaRecorder.state !== 'inactive') {
              mediaRecorder.stop();
            }
          }, Math.max(video.duration * 1000 + 5000, 30000));
          
        } catch (error) {
          reject(new Error('Video compression setup failed: ' + error.message));
        }
      };
      
      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        reject(new Error('Video loading failed'));
      };
      
      // Timeout for metadata loading
      setTimeout(() => {
        if (video.readyState === 0) {
          URL.revokeObjectURL(video.src);
          reject(new Error('Video metadata loading timeout'));
        }
      }, 10000);
    });
  };

  // Handle file input change with intelligent compression
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    const errors = [];
    const processedFiles = [];

    if (files.length === 0) return;

    setIsCompressing(true);
    setFileErrors([`Processing ${files.length} file(s)...`]);

    for (const file of files) {
      const fileSizeMB = (file.size / 1024 / 1024);
      
      if (!validateFile(file)) {
        errors.push(`❌ ${file.name} is not supported. Supported formats: Images (JPEG, PNG, GIF, WebP up to 10MB) | Videos (MP4, MOV, AVI, WebM, MKV up to 500MB)`);
        continue;
      }

      if (file.type.startsWith('image/')) {
        // Handle images directly
        processedFiles.push(file);
        errors.push(`✅ ${file.name}: Image added (${fileSizeMB.toFixed(1)}MB)`);
        
      } else if (file.type.startsWith('video/')) {
        // Intelligent video compression based on size
        const compressionThreshold = 25; // MB
        const shouldCompress = fileSizeMB > compressionThreshold;
        
        if (shouldCompress) {
          try {
            setCompressionProgress(prev => ({ ...prev, [file.name]: 0 }));
            errors.push(`🔄 Compressing ${file.name} (${fileSizeMB.toFixed(1)}MB)...`);
            setFileErrors([...errors]);
            
            const compressedFile = await compressVideo(file, file.name);
            
            if (compressedFile.size < file.size) {
              processedFiles.push(compressedFile);
              const compressedSizeMB = (compressedFile.size / 1024 / 1024);
              const compressionRatio = ((1 - compressedFile.size / file.size) * 100);
              
              // Remove the "compressing" message
              errors.pop();
              errors.push(`✅ ${file.name}: Compressed ${fileSizeMB.toFixed(1)}MB → ${compressedSizeMB.toFixed(1)}MB (${compressionRatio.toFixed(1)}% smaller)`);
            } else {
              // Compression didn't help much, use original
              processedFiles.push(file);
              errors.pop();
              errors.push(`✅ ${file.name}: Added directly (compression not beneficial)`);
            }
            
          } catch (error) {
            console.error('Compression error for', file.name, ':', error);
            // Try to add original file if compression fails and it's under a reasonable size
            if (fileSizeMB < 100) {
              processedFiles.push(file);
              errors.pop();
              errors.push(`⚠️ ${file.name}: Compression failed, added original file (${fileSizeMB.toFixed(1)}MB)`);
            } else {
              errors.pop();
              errors.push(`❌ ${file.name}: File too large and compression failed. Try a smaller file.`);
            }
          } finally {
            setCompressionProgress(prev => {
              const newProgress = { ...prev };
              delete newProgress[file.name];
              return newProgress;
            });
          }
        } else {
          // Small videos - add directly
          processedFiles.push(file);
          errors.push(`✅ ${file.name}: Video added directly (${fileSizeMB.toFixed(1)}MB)`);
        }
      }
    }

    setFileErrors(errors);
    setIsCompressing(false);
    
    if (processedFiles.length > 0) {
      setFormData(prev => ({
        ...prev,
        mediaFiles: [...prev.mediaFiles, ...processedFiles]
      }));
    }
    
    // Clear file input to allow re-uploading the same file
    e.target.value = '';
  };

  // Remove file from selection
  const handleRemoveFile = (index) => {
    setFormData(prev => ({
      ...prev,
      mediaFiles: prev.mediaFiles.filter((_, i) => i !== index)
    }));
  };

  // Handle immediate deletion of existing media
  const deleteMediaFromServer = async (mediaId, tipId) => {
    if (!mediaId) {
      console.error('❌ No media ID provided for deletion');
      return false;
    }

    try {
      console.log('🗑️ Attempting immediate deletion of media ID:', mediaId);
      
      const deleteFormData = new FormData();
      deleteFormData.append('action', 'delete');
      deleteFormData.append('media_id', mediaId);
      
      if (tipId) {
        deleteFormData.append('tip_id', tipId);
      }
      
      const deleteResponse = await fetch('https://harvesttogo.is-great.org/back/delete_media.php', {
        method: 'POST',
        body: deleteFormData
      });
      
      const responseText = await deleteResponse.text();
      console.log('🗑️ Immediate deletion response text:', responseText);
      
      try {
        const deleteResult = JSON.parse(responseText);
        if (deleteResult.status === 'success') {
          console.log('✅ Successfully deleted media ID:', mediaId);
          return true;
        } else {
          console.error('❌ Failed to delete media ID:', mediaId, '- Error:', deleteResult.message);
          return false;
        }
      } catch (parseError) {
        console.error('❌ JSON Parse Error during deletion:', parseError);
        return false;
      }
    } catch (error) {
      console.error('❌ Error during media deletion request:', error);
      return false;
    }
  };

    // Remove existing media file (marks it for deletion but doesn't actually delete until Save)
  const handleRemoveExistingMedia = async (media, index) => {
    console.log('🗑️ REMOVE CLICKED - Media object:', media);
    console.log('🗑️ REMOVE CLICKED - Index:', index);
    
    // Get media ID from different possible field names
    const mediaId = media.id || media.media_id || media.file_id || media.filename || media.file_path;
    
    console.log('🗑️ Extracted media ID:', mediaId);
    
    // Remove from existing media display immediately for responsive UI
    setExistingMedia(prev => {
      const newMedia = prev.filter((_, i) => i !== index);
      console.log('🗑️ Updated existing media list:', newMedia);
      return newMedia;
    });
    
    if (mediaId) {
      // Always add to deletion list rather than deleting immediately
      // This way, media is only deleted when the form is saved
      setMediaToDelete(prev => {
        // Only add if it's not already in the list
        if (!prev.includes(mediaId)) {
          const newList = [...prev, mediaId];
          console.log('🗑️ Added to deletion list for later processing:', newList);
          return newList;
        }
        return prev;
      });
      
      // Store removed media in a variable for potential restoration on cancel
      const mediaToRestore = [...existingMedia];
      
      // Update local storage to remember media pending deletion
      // This could be used to restore on page refresh or to confirm on cancel
      try {
        localStorage.setItem('pendingMediaDeletions', JSON.stringify({
          tipId: editTipData?.id || 'new',
          mediaIds: [...mediaToDelete, mediaId].filter((id, i, arr) => arr.indexOf(id) === i)
        }));
      } catch (e) {
        console.warn('Could not save pending deletions to localStorage:', e);
      }
    } else {
      console.error('❌ No valid media ID found for deletion:', media);
    }    alert(`🗑️ Video marked for deletion! It will be removed when you save the tip.`);
  };

  const handleFormSubmit = async (e, asDraft = false) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      alert('Please enter a title for the tip');
      return;
    }

    if (!formData.content.trim()) {
      alert('Please enter content for the tip');
      return;
    }

    if (formData.selectedCategories.length === 0) {
      alert('Please select at least one category');
      return;
    }

    try {
      const userData = JSON.parse(localStorage.getItem('user_data'));
      if (!userData || !userData.user_id) {
        alert('Please log in to post tips');
        return;
      }

      const form = new FormData();
      form.append('title', formData.title.trim());
      form.append('description', formData.content.trim());
      form.append('categories', formData.selectedCategories.join(','));
      form.append('posted_by', userData.user_id);
      form.append('status', asDraft ? 'draft' : 'published');
      form.append('is_draft', asDraft ? '1' : '0');
      
      // Handle link with HTTPS validation
      if (formData.link.trim() && formData.link.trim().length > 0) {
        const linkValue = formData.link.trim();
        
        if (!linkValue.startsWith('https://')) {
          alert('For security reasons, only HTTPS links are allowed. Please use a secure link starting with https://');
          return;
        }
        
        form.append('link', linkValue);
        console.log('📎 Adding link:', linkValue);
      } else {
        console.log('📎 No link provided or link is empty');
      }

      console.log('Form data being sent:', {
        title: formData.title.trim(),
        description: formData.content.trim(),
        categories: formData.selectedCategories.join(','),
        posted_by: userData.user_id,
        status: asDraft ? 'draft' : 'published',
        link: formData.link.trim() || 'not set',
        mediaFiles: formData.mediaFiles.length + ' files (will be uploaded separately)'
      });
      
      if (editTipData) {
        form.append('tip_id', editTipData.id);
        console.log('🔧 CRITICAL: tip_id being sent:', editTipData.id);
      } else {
        console.log('🔧 CRITICAL: Creating NEW tip (no tip_id)');
      }

      const tipEndpoint = editTipData 
        ? 'https://harvesttogo.is-great.org/back/edit/edit_tips.php'
        : 'https://harvesttogo.is-great.org/back/tips.php';

      console.log('🔧 Sending request to:', tipEndpoint);
      console.log('🔧 Edit mode:', !!editTipData);
      console.log('🔧 Tip ID:', editTipData ? editTipData.id : 'N/A');
      
      // Log all form data entries
      console.log('🔧 FormData entries:');
      for (let pair of form.entries()) {
        console.log(`  ${pair[0]}: ${pair[1]}`);
      }

      const response = await fetch(tipEndpoint, {
        method: 'POST',
        body: form
      });
      
      console.log('🔧 Response status:', response.status);
      console.log('🔧 Response ok:', response.ok);

      let result;
      const responseText = await response.text();
      console.log('🔧 Raw response from server:', responseText);
      
      try {
        result = JSON.parse(responseText);
        console.log('🔧 Parsed result:', result);
      } catch (e) {
        if (response.ok) {
          console.log('Operation succeeded but returned invalid JSON');
          result = { status: 'success' };
        } else {
          console.error('Server returned invalid JSON response:', responseText);
          throw new Error('Failed to save tip');
        }
      }

      if (result.status === 'success' || response.ok) {
        let mediaError = false;
        
        // Handle deletion of existing media files (only when editing) - REAL DELETION
        if (editTipData && mediaToDelete.length > 0) {
          console.log('🗑️ STARTING MEDIA DELETION PROCESS');
          console.log('🗑️ Media IDs to delete:', mediaToDelete);
          console.log('🗑️ Tip ID:', editTipData.id);
          
          let deletionSuccess = false;
          
          try {
            // Delete each media file from the server using real backend
            for (const mediaId of mediaToDelete) {
              console.log('🗑️ Deleting media ID:', mediaId);
              
              // Set up retry mechanism to handle temporary database errors
              const maxRetries = 2;
              let attempt = 0;
              let success = false;
              
              while (attempt <= maxRetries && !success) {
                attempt++;
                try {
                  const deleteFormData = new FormData();
                  deleteFormData.append('action', 'delete');
                  deleteFormData.append('media_id', mediaId);
                  deleteFormData.append('tip_id', editTipData.id);
                  
                  const deleteResponse = await fetch('https://harvesttogo.is-great.org/back/delete_media.php', {
                    method: 'POST',
                    body: deleteFormData
                  });
                  
                  // Debug: Log the raw response
                  const responseText = await deleteResponse.text();
                  console.log(`🗑️ Raw response text (attempt ${attempt}/${maxRetries}):`, responseText);
                  
                  let deleteResult;
                  try {
                    deleteResult = JSON.parse(responseText);
                  } catch (parseError) {
                    console.error('❌ JSON Parse Error:', parseError);
                    console.error('❌ Response was:', responseText);
                    
                    if (attempt >= maxRetries) {
                      throw new Error(`Invalid JSON response: ${responseText.substring(0, 100)}...`);
                    }
                    
                    // Wait before retry
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    continue;
                  }
                  
                  console.log('🗑️ Delete response for media', mediaId, ':', deleteResult);
                  
                  if (deleteResult.status === 'success') {
                    console.log('✅ Successfully deleted media ID:', mediaId, 'from database and server');
                    deletionSuccess = true;
                    success = true;
                  } else if (deleteResult.message && deleteResult.message.includes('Media not found')) {
                    // This is actually OK - the media was likely already deleted during the initial removal
                    console.log('ℹ️ Media ID', mediaId, 'was already deleted previously');
                    deletionSuccess = true;
                    success = true;
                  } else if (deleteResult.message && (
                    deleteResult.message.includes('No database selected') || 
                    deleteResult.message.includes('SQLSTATE[3D000]')
                  )) {
                    console.log(`⚠️ Database selection issue detected, retrying (${attempt}/${maxRetries})...`);
                    // Wait before retry
                    await new Promise(resolve => setTimeout(resolve, 1000));
                  } else {
                    if (attempt >= maxRetries) {
                      console.error('❌ Failed to delete media ID after multiple attempts:', mediaId, '- Error:', deleteResult.message);
                      throw new Error(`Failed to delete media ID ${mediaId}: ${deleteResult.message}`);
                    }
                    // Wait before retry
                    await new Promise(resolve => setTimeout(resolve, 1000));
                  }
                } catch (retryError) {
                  if (attempt >= maxRetries) {
                    throw retryError;
                  }
                  console.log(`⚠️ Error during attempt ${attempt}/${maxRetries}, retrying...`, retryError);
                  // Wait before retry
                  await new Promise(resolve => setTimeout(resolve, 1000));
                }
              }
            }
            
            if (deletionSuccess) {
              console.log('✅ ALL MEDIA FILES DELETED SUCCESSFULLY FROM DATABASE AND SERVER');
              setMediaToDelete([]);
              localStorage.removeItem('pendingMediaDeletions');
              
              // Refresh the list of existing media to ensure UI is synchronized with server
              if (editTipData && editTipData.id) {
                try {
                  const refreshResponse = await fetch(`https://harvesttogo.is-great.org/back/tip_media.php`, {
                    method: 'POST',
                    body: JSON.stringify({ tip_id: editTipData.id }),
                    headers: {
                      'Content-Type': 'application/json'
                    }
                  });
                  
                  const refreshData = await refreshResponse.json();
                  if (refreshData.status === 'success' && refreshData.all_media) {
                    console.log('✅ Refreshed media list after deletion:', refreshData.all_media);
                    // No need to update existing media here as we've already removed them from UI
                  }
                } catch (refreshError) {
                  console.error('⚠️ Failed to refresh media list:', refreshError);
                  // Continue with saving despite refresh failure
                }
              }
            }
            
          } catch (error) {
            console.error('❌ Error during backend media deletion:', error);
            
            // Check if all errors are just "Media not found" which is actually OK
            if (error.message && error.message.includes('Media not found')) {
              console.log('ℹ️ All media files were already deleted previously, continuing with save');
              // This is not really an error - the files were already deleted in the initial removal
              setMediaToDelete([]); // Clear the list since the files don't exist anyway
            } else {
              // Don't clear mediaToDelete list if deletion failed
              // Only clear UI but keep track of media that need deletion for next attempt
              // But don't block the user from saving other changes
              
              // Ask user if they want to proceed with saving despite media deletion failure
              const confirmContinue = window.confirm(
                "Some media files could not be deleted due to a server error. Do you want to continue saving other changes?\n\n" +
                "You can try removing the media again after saving."
              );
              
              if (confirmContinue) {
                // Allow form to complete but note the issue
                console.log('🚧 User chose to continue despite media deletion failure');
                // Don't clear mediaToDelete to remember the files that failed to delete
              } else {
                // Stop form submission if user doesn't want to continue
                throw new Error('Media deletion failed - save canceled by user');
              }
            }
          }
        }
        
        // Handle media files separately to prevent duplication
        if (formData.mediaFiles.length > 0) {
          try {
            console.log(`Uploading ${formData.mediaFiles.length} media files separately...`);
            const mediaForm = new FormData();
            
            const tipId = result.tip_id || (editTipData ? editTipData.id : null);
            if (!tipId) {
              throw new Error('No tip ID available for media upload');
            }
            
            mediaForm.append('tip_id', tipId);
            
            formData.mediaFiles.forEach((file, index) => {
              console.log(`Adding media file ${index + 1}:`, file.name, `(${(file.size / 1024 / 1024).toFixed(2)}MB)`);
              mediaForm.append(`media[${index}]`, file);
            });

            const mediaResponse = await fetch('https://harvesttogo.is-great.org/back/tip_media.php', {
              method: 'POST',
              body: mediaForm
            });

            const responseText = await mediaResponse.text();
            console.log('📤 Media upload response:', responseText);
            
            try {
              const mediaResult = JSON.parse(responseText);
              if (mediaResult.status === 'success') {
                console.log('✅ Media upload successful:', mediaResult.message);
                
                // If we have newly uploaded media, update the UI to show them
                if (mediaResult.all_media && mediaResult.all_media.length > 0) {
                  console.log('✅ New media list after upload:', mediaResult.all_media);
                  
                  // If we're editing, we should refresh the existing media list
                  if (editTipData && editTipData.id) {
                    setExistingMedia(mediaResult.all_media);
                  }
                  
                  // Clear the media files array to prevent duplicate uploads
                  setFormData(prev => ({
                    ...prev,
                    mediaFiles: []
                  }));
                }
              } else {
                console.warn('⚠️ Media upload warning:', mediaResult.message || mediaResult);
                mediaError = true;
              }
            } catch (jsonError) {
              console.error('❌ JSON parsing error for media upload:', jsonError);
              
              if (mediaResponse.ok && responseText.includes('success')) {
                console.log('✅ Media upload completed (detected success in response)');
              } else if (mediaResponse.ok) {
                console.log('✅ Media upload completed (HTTP 200 OK)');
              } else {
                console.warn('❌ Media upload failed:', responseText);
                mediaError = true;
              }
            }
          } catch (uploadError) {
            console.error('❌ Media upload failed:', uploadError);
            mediaError = true;
          }
        } else {
          console.log('ℹ️ No media files to upload');
        }

        const action = editTipData 
          ? (asDraft ? 'moved to drafts' : 'updated')
          : (asDraft ? 'saved as draft' : 'published');
        
        const message = editTipData
          ? (asDraft ? 'Tip successfully moved to drafts' : 'Tip successfully updated')
          : (asDraft ? 'Tip successfully saved as draft' : 'Tip successfully published');
          
        // Count both new uploaded media and existing media that weren't deleted
        const totalMedia = formData.mediaFiles.length + existingMedia.length;
        const mediaMessage = totalMedia > 0 ? ` with ${totalMedia} media file(s)` : '';
        const deletedMessage = mediaToDelete.length > 0 ? ` (${mediaToDelete.length} media files couldn't be deleted)` : '';
        
        const finalMessage = `${message}${mediaMessage}${deletedMessage}`;
        
        // If there were media issues, add details to the message
        if (mediaToDelete.length > 0) {
          console.warn('⚠️ Some media files could not be deleted:', mediaToDelete);
          // We'll keep these IDs in the state so they can be deleted on next save
        } else {
          // Clear the deletion list if everything was successful
          setMediaToDelete([]);
        }
        
        onSuccess(finalMessage);
        onClose();
        
        if (mediaError) {
          alert('⚠️ Tip was saved successfully, but some media files may not have uploaded correctly. Please check the tip to verify all media appears properly.');
        }
      } else if (result.status === 'error') {
        console.error('Server reported error:', result.message);
        alert(result.message || 'Failed to save tip');
      }
    } catch (error) {
      if (error.message !== 'Failed to save tip') {
        console.warn('Operation completed with warning:', error);
      }
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ width: '800px', maxWidth: '90%', margin: '20px auto' }}>
        <div className="modal-header" style={{ backgroundColor: '#347928', color: 'white', padding: '15px 20px' }}>
          <h2 className="modal-title" style={{ margin: 0 }}>
            <i className="fas fa-lightbulb" style={{ marginRight: '10px' }}></i>
            {editTipData ? 'Edit Tip' : 'Add New Tip'}
          </h2>
          <button
            className="close-button"
            onClick={onClose}
            aria-label="Close"
            style={{
              position: 'absolute',
              right: '15px',
              top: '15px',
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '20px',
              cursor: 'pointer'
            }}
          >
            &#10005;
          </button>
        </div>
        <div className="modal-body">
          {/* Debug info removed */}
          
          <form onSubmit={(e) => handleFormSubmit(e, isDraft)}>
            <div className="form-group">
              <label htmlFor="title">Title</label>
              <input
                type="text"
                id="title"
                className="form-control"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="content">Content</label>
              <textarea
                id="content"
                className="form-control"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                required
                rows="6"
              />
            </div>

            <div className="form-group">
              <label htmlFor="link">External Link (Optional)</label>
              <input
                type="url"
                id="link"
                className="form-control"
                value={formData.link}
                onChange={(e) => {
                  const value = e.target.value;
                  setFormData({ ...formData, link: value });
                }}
                placeholder="https://example.com"
              />
              {formData.link && !formData.link.startsWith('https://') && (
                <div className="text-danger mt-1" style={{ fontSize: '0.85rem' }}>
                  <i className="fas fa-exclamation-triangle mr-1"></i>
                  For security reasons, only HTTPS links are allowed. Please use a secure link starting with 'https://'.
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Categories</label>
              <div className="category-grid">
                {categories.map(category => (
                  <div key={category} className="category-item">
                    <input
                      type="checkbox"
                      id={`category-${category}`}
                      checked={formData.selectedCategories.includes(category)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            selectedCategories: [...formData.selectedCategories, category]
                          });
                        } else {
                          setFormData({
                            ...formData,
                            selectedCategories: formData.selectedCategories.filter(c => c !== category)
                          });
                        }
                      }}
                    />
                    <label htmlFor={`category-${category}`}>{category}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Media (Images/Videos)</label>
              <div style={{ 
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#f8f9fa', 
                padding: '12px',
                borderRadius: '6px',
                border: '1px solid #e0e0e0',
                marginBottom: '12px'
              }}>
                <div style={{ 
                  display: 'flex',
                  alignItems: 'center', 
                  marginBottom: '8px',
                  gap: '8px'
                }}>
                  <span style={{ 
                    fontSize: '18px', 
                    color: '#4a90e2',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}>
                    📷
                  </span>
                  <span style={{ 
                    fontSize: '14px', 
                    color: '#333',
                    fontWeight: '500' 
                  }}>
                    Images: <span style={{ color: '#666', fontWeight: 'normal' }}>JPEG, PNG, GIF, WebP (up to 10MB)</span>
                  </span>
                </div>
                <div style={{ 
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ 
                    fontSize: '18px', 
                    color: '#4a90e2',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}>
                    🎥
                  </span>
                  <span style={{ 
                    fontSize: '14px', 
                    color: '#333',
                    fontWeight: '500'
                  }}>
                    Videos: <span style={{ color: '#666', fontWeight: 'normal' }}>MP4, MOV, AVI, WebM, MKV (up to 500MB)</span>
                  </span>
                </div>
                <div style={{ 
                  display: 'flex',
                  alignItems: 'center',
                  marginTop: '8px',
                  gap: '8px',
                  backgroundColor: '#fefbe7',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #ffeeba'
                }}>
                  <span style={{ 
                    fontSize: '16px', 
                    color: '#856404',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}>
                    💡
                  </span>
                  <span style={{ 
                    fontSize: '13px', 
                    color: '#856404'
                  }}>
                    Videos over 25MB are automatically compressed for faster uploads
                  </span>
                </div>
              </div>
              <input
                type="file"
                className="form-control"
                style={{
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid #ced4da',
                  backgroundColor: '#fff',
                  width: '100%'
                }}
                onChange={handleFileChange}
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/avi,video/mov,video/wmv,video/flv,video/webm,video/mkv"
                multiple
                disabled={isCompressing}
              />
              
              {Object.keys(compressionProgress).length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <h4>Compressing Videos...</h4>
                  {Object.entries(compressionProgress).map(([fileName, progress]) => (
                    <div key={fileName} style={{ marginBottom: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                        <span>{fileName}</span>
                        <span>{progress}%</span>
                      </div>
                      <div style={{ 
                        width: '100%', 
                        height: '8px', 
                        backgroundColor: '#e0e0e0', 
                        borderRadius: '4px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${progress}%`,
                          height: '100%',
                          backgroundColor: '#347928',
                          transition: 'width 0.3s ease'
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {fileErrors.length > 0 && (
                <div className="error-messages" style={{ marginTop: '1rem' }}>
                  {fileErrors.map((error, index) => (
                    <div 
                      key={index} 
                      className={error.startsWith('✅') ? 'success-message' : 
                               error.startsWith('❌') ? 'error-message' : 'info-message'}
                      style={{
                        padding: '0.5rem',
                        margin: '0.25rem 0',
                        borderRadius: '4px',
                        fontSize: '14px',
                        backgroundColor: error.startsWith('✅') ? '#d4edda' : 
                                       error.startsWith('❌') ? '#f8d7da' : '#e2e3e5',
                        color: error.startsWith('✅') ? '#155724' : 
                               error.startsWith('❌') ? '#721c24' : '#383d41',
                        border: `1px solid ${error.startsWith('✅') ? '#c3e6cb' : 
                                           error.startsWith('❌') ? '#f5c6cb' : '#d6d8db'}`
                      }}
                    >
                      {error}
                    </div>
                  ))}
                </div>
              )}
              
              {existingMedia.length > 0 && (
                <div>
                  <h4 style={{ margin: '1rem 0 0.5rem 0', color: '#333' }}>Current Media Files</h4>
                  <div className="media-previews" style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1rem'
                  }}>
                    {existingMedia.map((media, index) => (
                      <div key={`existing-${media.id || index}`} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        padding: '0.5rem',
                        background: '#f8f9fa'
                      }}>
                        <div style={{
                          width: '100%',
                          aspectRatio: '16/9',
                          overflow: 'hidden',
                          borderRadius: '4px'
                        }}>
                          {media.file_type === 'image' ? (
                            <img 
                              src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`}
                              alt={`Existing media ${index}`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <video 
                              src={`https://harvesttogo.is-great.org/back/assets/${media.file_path}`}
                              controls
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          )}
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleRemoveExistingMedia(media, index)}
                          style={{
                            backgroundColor: '#dc3545',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '0.5rem',
                            cursor: 'pointer',
                            fontSize: '14px',
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem'
                          }}
                        >
                          <i className="fas fa-trash-alt"></i>
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {formData.mediaFiles.length > 0 && (
                <div>
                  <h4 style={{ margin: '1rem 0 0.5rem 0', color: '#333' }}>
                    {existingMedia.length > 0 ? 'New Media Files' : 'Media Files'}
                  </h4>
                  <div className="media-previews" style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '1rem',
                    marginTop: '0.5rem'
                  }}>
                    {formData.mediaFiles.map((file, index) => (
                      <div key={`new-${index}`} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        padding: '0.5rem',
                        background: '#fff'
                      }}>
                        <div style={{
                          width: '100%',
                          aspectRatio: '16/9',
                          overflow: 'hidden',
                          borderRadius: '4px'
                        }}>
                          {file.type.startsWith('image/') ? (
                            <img 
                              src={URL.createObjectURL(file)} 
                              alt={`Preview ${index}`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <video 
                              src={URL.createObjectURL(file)} 
                              controls
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          )}
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleRemoveFile(index)}
                          style={{
                            backgroundColor: '#dc3545',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '0.5rem',
                            cursor: 'pointer',
                            fontSize: '14px',
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem'
                          }}
                        >
                          <i className="fas fa-trash-alt"></i>
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Add handleCancel function */}
            <div className="button-group" style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  // Restore original media state when canceling
                  if (mediaToDelete.length > 0) {
                    console.log('🔄 Restoring original media state on cancel');
                    setExistingMedia(originalMedia);
                    setMediaToDelete([]);
                    // Clear any pending deletions from local storage
                    localStorage.removeItem('pendingMediaDeletions');
                  }
                  // Call the original onClose function
                  onClose();
                }}
                className="secondary-button"
              >
                Cancel
              </button>
              
              {editingIsDraft ? (
                <>
                  <button
                    type="button"
                    onClick={(e) => handleFormSubmit(e, true)}
                    className="primary-button"
                    style={{ backgroundColor: '#4a90e2' }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleFormSubmit(e, false)}
                    className="primary-button"
                    style={{ backgroundColor: '#347928' }}
                  >
                    Publish
                  </button>
                </>
              ) : (
                <>
                  {editTipData && !editingIsDraft && (
                    <button
                      type="button"
                      onClick={(e) => handleFormSubmit(e, true)}
                      className="primary-button"
                      style={{ backgroundColor: '#6c757d' }}
                    >
                      Save to Drafts
                    </button>
                  )}
                  {!editTipData && (
                    <button
                      type="button"
                      onClick={(e) => handleFormSubmit(e, true)}
                      className="primary-button"
                      style={{ backgroundColor: '#6c757d' }}
                    >
                      Save as Draft
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleFormSubmit(e, false)}
                    className="primary-button"
                    style={{ backgroundColor: '#347928' }}
                  >
                    {editTipData ? 'Save' : 'Publish'}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

AddTipModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  onSuccess: PropTypes.func.isRequired,
  editTipData: PropTypes.object
};

export default AddTipModal;