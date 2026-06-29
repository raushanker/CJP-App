/**
 * CJP App — Image Optimization Utility
 * 
 * Intercepts raw Cloudinary URLs and appends transformations to
 * ensure optimal loading speeds and reduced bandwidth usage.
 */

export const getOptimizedCloudinaryUrl = (originalUrl: string | null | undefined, width: number = 800): string | undefined => {
  if (!originalUrl || typeof originalUrl !== 'string') return originalUrl || undefined;

  // Only optimize if it's a Cloudinary URL
  if (!originalUrl.includes('res.cloudinary.com')) {
    return originalUrl;
  }

  // If the URL already has transformations, skip to avoid double-transformation errors
  if (originalUrl.match(/\/upload\/[cwqh]_[0-9a-zA-Z,]+\//)) {
    return originalUrl;
  }

  // Inject transformations right after /upload/
  // Example: .../upload/v12345/image.jpg -> .../upload/c_limit,w_800,q_auto,f_auto/v12345/image.jpg
  return originalUrl.replace('/upload/', `/upload/c_limit,w_${width},q_auto,f_auto/`);
};
