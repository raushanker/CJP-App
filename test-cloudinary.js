const fs = require('fs');

async function testUpload() {
  const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/dpz3apqug/image/upload`;
  const formData = new FormData();
  
  // Create a simple 1x1 black pixel base64 image
  const base64Image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  
  const blob = await (await fetch(base64Image)).blob();
  formData.append('file', blob, 'test.png');
  formData.append('upload_preset', 'CJPINDIA');
  formData.append('folder', 'cjp_posts');

  try {
    const response = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`Cloudinary upload failed (${response.status}): ${errorBody}`);
    } else {
      const data = await response.json();
      console.log('Success!', data.secure_url);
    }
  } catch (err) {
    console.error('Network error:', err);
  }
}

testUpload();
