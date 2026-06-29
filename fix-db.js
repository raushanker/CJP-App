const fs = require('fs');

async function removeImages() {
  // Update Firestore via REST API to empty array
  const postsToUpdate = ['13SRGOwqtptvvOU1uXrw', 'FbXZYdvtPNtqvLpkHM0r'];
  
  for (const postId of postsToUpdate) {
    const updateUrl = `https://firestore.googleapis.com/v1/projects/cjpindia-f61b1/databases/(default)/documents/posts/${postId}?updateMask.fieldPaths=images`;
    
    const reqBody = {
      fields: {
        images: {
          arrayValue: {
            values: []
          }
        }
      }
    };

    try {
      const patchRes = await fetch(updateUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody)
      });
      if (patchRes.ok) {
        console.log(`Removed images from post ${postId} successfully`);
      } else {
        console.error(`Failed to update post ${postId}:`, await patchRes.text());
      }
    } catch (err) {
      console.error('Firestore update error:', err);
    }
  }
}

removeImages();
