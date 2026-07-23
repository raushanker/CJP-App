/**
 * CJP App — Cloudinary Upload Helper
 * 
 * Uploads an image from a local URI to Cloudinary using the unsigned upload
 * preset. Uses base64 encoding natively to avoid FormData bugs, and fetch on Web.
 * - Enforces 10 MB limit before upload
 * - Requests Cloudinary eager transformations: auto quality, auto format (WebP/AVIF)
 */
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

// WARNING: Hardcoded for development. In production, securely provide these from backend.
const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dpz3apqug';
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'CJPINDIA';
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Upload an image to Cloudinary using Base64 Data URI approach.
 * - Auto quality + auto format (WebP/AVIF) are applied via eager transformation
 * - Enforces 10 MB upload limit
 *
 * @param uri    - Local file URI (e.g. from expo-image-picker)
 * @param folder - Cloudinary folder to organise the upload
 * @returns      { secure_url, public_id }
 */
export async function uploadImage(
  uri: string,
  folder: string = 'general',
): Promise<{ secure_url: string; public_id: string }> {
  try {
    let dataUri = uri;

    // Convert local files to base64 data URI to avoid FormData/fetch/uploadAsync bugs
    if (!uri.startsWith('data:')) {
       if (Platform.OS === 'web') {
          // Keep URI as is, we will fetch the blob below
       } else {
          const correctUri = Platform.OS === 'android' && !uri.startsWith('file://') ? `file://${uri}` : uri;
          
          // Enforce 10MB maximum file size BEFORE uploading
          const file = new File(correctUri);
          const fileSize = await file.size;
          if (fileSize && fileSize > MAX_SIZE_BYTES) {
            throw new Error('Image exceeds the maximum allowed size of 10MB. Please choose a smaller image.');
          }

          const base64 = await file.base64();
          const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
          let mime = 'image/jpeg';
          if (extension === 'png') mime = 'image/png';
          if (extension === 'gif') mime = 'image/gif';
          if (extension === 'webp') mime = 'image/webp';
          dataUri = `data:${mime};base64,${base64}`;
       }
    }

    const formData = new FormData();
    
    if (Platform.OS === 'web' && !uri.startsWith('data:')) {
       const r = await fetch(uri);
       const blob = await r.blob();
       // Check blob size
       if (blob.size > MAX_SIZE_BYTES) {
         throw new Error('Image exceeds the maximum allowed size of 10MB. Please choose a smaller image.');
       }
       formData.append('file', blob, `upload_${Date.now()}.jpg`);
    } else {
       formData.append('file', dataUri);
    }
    
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', folder);
    // Auto quality + format (Cloudinary will choose WebP/AVIF) — preserves text/faces
    formData.append('quality', 'auto:good');
    formData.append('fetch_format', 'auto');

    const response = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Upload failed');
    }

    return {
      secure_url: data.secure_url,
      public_id: data.public_id
    };
  } catch (error: any) {
    console.error('[CLOUDINARY] Upload failed:', error);
    throw error;
  }
}

export async function deleteImagesFromCloudinary(publicIds: string[]): Promise<void> {
  // Cloudinary deletion from client requires signed requests.
  // Log only — actual deletion handled server-side or via admin API.
  console.log(`[CLOUDINARY] Delete requested for: ${publicIds.join(', ')}`);
}

export async function deleteImage(publicId: string): Promise<void> {
  console.log(`[CLOUDINARY] Delete requested for: ${publicId}`);
}

export default uploadImage;
