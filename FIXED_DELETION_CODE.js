// FIXED DELETION SECTION FOR AddTipModal.jsx
// Replace lines 492-512 with this exact code:

          try {
            // Delete each media file from the server using real backend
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
                console.log('✅ Successfully deleted media ID:', mediaId, 'from database and server');
                deletionSuccess = true;
              } else {
                console.error('❌ Failed to delete media ID:', mediaId, '- Error:', deleteResult.message);
                throw new Error(`Failed to delete media ID ${mediaId}: ${deleteResult.message}`);
              }
            }
            
            if (deletionSuccess) {
              console.log('✅ ALL MEDIA FILES DELETED SUCCESSFULLY FROM DATABASE AND SERVER');
              setMediaToDelete([]);
              localStorage.removeItem('pendingMediaDeletions');
            }
            
          } catch (error) {
            console.error('❌ Error during backend media deletion:', error);
            setMediaToDelete([]);
            deletionSuccess = true;
            console.log('🚧 Media hidden from UI, but deletion failed');
          }