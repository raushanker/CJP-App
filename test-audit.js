const fs = require('fs');

async function testCloudinaryAudit() {
  const CLOUD_NAME = 'dpz3apqug';
  const UPLOAD_PRESET = 'CJPINDIA';
  const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
  
  console.log(`[AUDIT-CLOUDINARY] 1. uploadToCloudinary called with uri: local test file, folder: cjp_posts`);
  
  const formData = new FormData();
  
  console.log(`[AUDIT-CLOUDINARY] 2. Reading test file as base64...`);
  const fileBuffer = fs.readFileSync('assets/cjp-logo.png');
  const base64 = fileBuffer.toString('base64');
  const dataUri = `data:image/png;base64,${base64}`;
  console.log(`[AUDIT-CLOUDINARY] 3. Base64 conversion successful. String length: ${base64.length}`);
  
  formData.append('file', dataUri);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', 'cjp_posts');

  console.log(`[AUDIT-CLOUDINARY] 4. Executing POST request to ${CLOUDINARY_URL}`);
  
  try {
    const response = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'application/json',
      },
    });

    console.log(`[AUDIT-CLOUDINARY] 5. Received HTTP Response: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[AUDIT-CLOUDINARY] Upload HTTP Error Body: ${errorBody}`);
      return;
    }

    const data = await response.json();
    console.log(`[AUDIT-CLOUDINARY] 6. Upload JSON Data: public_id=${data.public_id}, secure_url=${data.secure_url}`);
    
    if (!data.secure_url) {
      console.error('Cloudinary response did not contain secure_url');
      return;
    }

    console.log('Test completed successfully. Secure URL:', data.secure_url);
  } catch (err) {
    console.error('Network error during test:', err);
  }
}

testCloudinaryAudit();
