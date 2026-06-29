import { v2 as cloudinary } from 'cloudinary';
import { Cloudinary } from '@cloudinary/url-gen';

// 1. Configure Cloudinary
cloudinary.config({
  cloud_name: 'dpz3apqug',
  api_key: '581842218223173',
  api_secret: 'eXunwOm4dvYC-gc3K0vdLOnQZpI'
});

async function run() {
  try {
    console.log('Uploading image...');
    
    // 2. Upload an image
    // We upload a sample image from Cloudinary's demo domain
    const uploadResult = await cloudinary.uploader.upload('https://res.cloudinary.com/demo/image/upload/sample.jpg', {
      public_id: 'sample_uploaded'
    });
    
    console.log('\n--- Upload Result ---');
    console.log(`Secure URL: ${uploadResult.secure_url}`);
    console.log(`Public ID: ${uploadResult.public_id}`);

    // 3. Get image details
    // The upload result already contains metadata, we can extract it:
    console.log('\n--- Image Metadata ---');
    console.log(`Width: ${uploadResult.width}px`);
    console.log(`Height: ${uploadResult.height}px`);
    console.log(`Format: ${uploadResult.format}`);
    console.log(`File Size: ${uploadResult.bytes} bytes`);

    // 4. Transform the image
    // The @cloudinary/url-gen is perfect for frontend transformations
    const cld = new Cloudinary({
      cloud: { cloudName: 'dpz3apqug' }
    });

    // Generate a transformed version using f_auto (automatic format) and q_auto (automatic quality)
    const myImage = cld.image(uploadResult.public_id);
    
    // f_auto: Automatically delivers the image in the most efficient format for the user's browser (e.g., WebP/AVIF instead of JPEG).
    // q_auto: Automatically adjusts the compression quality to minimize file size without visible degradation.
    myImage.format('auto').quality('auto');
    
    const transformedUrl = myImage.toURL();
    
    console.log('\n--- Transformed Image ---');
    console.log('Done! Click link below to see optimized version of the image. Check the size and the format.');
    console.log(transformedUrl);

  } catch (error) {
    console.error('Error during Cloudinary script execution:', error);
  }
}

run();
