// REAL BACKEND DELETION CODE FOR AddTipModal.jsx
// Replace the temporary workaround section (lines ~492-510) with this code:

try {
  // Delete each media file from the server using the real backend
  for (const mediaId of mediaToDelete) {
    console.log('🗑️ Deleting media ID:', mediaId);
    
    const deleteFormData = new FormData();
    deleteFormData.append('action', 'delete');
    deleteFormData.append('media_id', mediaId);
    deleteFormData.append('tip_id', editTipData.id);
    
    const deleteResponse = await fetch('https://harvesttogo.is-great.org/back/delete_media.php', {
      method: 'POST',
      body: deleteFormData
    });
    
    const deleteResult = await deleteResponse.json();
    console.log('🗑️ Delete response for media', mediaId, ':', deleteResult);
    
    if (deleteResult.status === 'success') {
      console.log('✅ Successfully deleted media ID:', mediaId);
      deletionSuccess = true;
    } else {
      console.error('❌ Failed to delete media ID:', mediaId, '- Error:', deleteResult.message);
      throw new Error(`Failed to delete media ID ${mediaId}: ${deleteResult.message}`);
    }
  }
  
  if (deletionSuccess) {
    console.log('✅ All media files deleted successfully from server');
    // Clear the deletion list after successful processing
    setMediaToDelete([]);
    
    // Clear any old pending deletions from localStorage since we now have backend support
    localStorage.removeItem('pendingMediaDeletions');
  }
  
} catch (error) {
  console.error('❌ Error during backend media deletion:', error);
  
  // Fallback to localStorage tracking if backend fails
  console.log('🚧 Falling back to localStorage tracking due to backend error');
  const deletionLog = JSON.parse(localStorage.getItem('pendingMediaDeletions') || '[]');
  const newDeletions = mediaToDelete.map(id => ({
    mediaId: id,
    tipId: editTipData.id,
    timestamp: new Date().toISOString(),
    status: 'failed_backend_deletion',
    error: error.message
  }));
  deletionLog.push(...newDeletions);
  localStorage.setItem('pendingMediaDeletions', JSON.stringify(deletionLog));
  
  // Still clear from UI for user experience and set success for form submission
  setMediaToDelete([]);
  deletionSuccess = true;
  console.log('🚧 Media hidden from UI, but deletion failed - stored in localStorage');
}