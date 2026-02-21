import { objectStorageClient } from "../objectStorage";

/**
 * Get bucket and private directory from environment
 */
function getBucketConfig() {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  const privateDir = process.env.PRIVATE_OBJECT_DIR || '.private';
  
  if (!bucketId) {
    throw new Error('DEFAULT_OBJECT_STORAGE_BUCKET_ID not configured');
  }
  
  return { bucketId, privateDir };
}

/**
 * Build organization-scoped path for file storage
 * @param organizationId - Organization ID for multi-tenant isolation
 * @param category - File category (orders, broker-messages, onboarding)
 * @param filename - Filename or path within category
 */
export function buildOrgPath(organizationId: number | null, category: string, filename: string): string {
  const orgPrefix = organizationId ? `org-${organizationId}` : 'shared';
  return `${orgPrefix}/${category}/${filename}`;
}

/**
 * Upload a file to object storage with organization isolation
 * @param key - Storage key (path) for the file (should use buildOrgPath)
 * @param data - File buffer or string data
 * @param contentType - MIME type of the file
 * @param organizationId - Organization ID for metadata
 * @param uploadedBy - User/Driver ID who uploaded
 */
export async function uploadToObjectStorage(
  key: string,
  data: Buffer | string,
  contentType: string = 'application/octet-stream',
  organizationId?: number | null,
  uploadedBy?: number
): Promise<void> {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    
    await file.save(data, {
      contentType,
      metadata: {
        uploadedAt: new Date().toISOString(),
        organizationId: organizationId?.toString() || 'null',
        uploadedBy: uploadedBy?.toString() || 'unknown',
      }
    });
    
    console.log(`[ObjectStorage] Uploaded: ${fullPath} (org: ${organizationId || 'shared'})`);
  } catch (error: any) {
    console.error(`[ObjectStorage] Upload failed for ${key}:`, error);
    throw new Error(`Failed to upload file: ${error.message}`);
  }
}

/**
 * Retrieve a file from object storage
 * @param key - Storage key (path) of the file
 * @param expectedOrgId - Expected organization ID for validation (optional)
 * @returns File buffer
 */
export async function getObjectUrl(key: string, expectedOrgId?: number | null): Promise<Buffer> {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    
    // Optional: validate organization ownership via metadata
    if (expectedOrgId !== undefined) {
      const [metadata] = await file.getMetadata();
      const fileOrgId = metadata.metadata?.organizationId;
      
      if (fileOrgId && fileOrgId !== 'null' && fileOrgId !== expectedOrgId?.toString()) {
        console.error(`[ObjectStorage] Access denied: file belongs to org ${fileOrgId}, requested by org ${expectedOrgId}`);
        throw new Error('Access denied: file belongs to another organization');
      }
    }
    
    const [data] = await file.download();
    console.log(`[ObjectStorage] Downloaded: ${fullPath}`);
    return data;
  } catch (error: any) {
    console.error(`[ObjectStorage] Download failed for ${key}:`, error);
    throw new Error(`Failed to retrieve file: ${error.message}`);
  }
}

/**
 * Delete a file from object storage
 * @param key - Storage key (path) of the file
 * @param expectedOrgId - Expected organization ID for validation (optional)
 */
export async function deleteObject(key: string, expectedOrgId?: number | null): Promise<void> {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    
    // Optional: validate organization ownership via metadata
    if (expectedOrgId !== undefined) {
      const [metadata] = await file.getMetadata();
      const fileOrgId = metadata.metadata?.organizationId;
      
      if (fileOrgId && fileOrgId !== 'null' && fileOrgId !== expectedOrgId?.toString()) {
        console.error(`[ObjectStorage] Delete denied: file belongs to org ${fileOrgId}, requested by org ${expectedOrgId}`);
        throw new Error('Access denied: file belongs to another organization');
      }
    }
    
    await file.delete();
    console.log(`[ObjectStorage] Deleted: ${fullPath}`);
  } catch (error: any) {
    console.error(`[ObjectStorage] Delete failed for ${key}:`, error);
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Generate a server URL for accessing a file through our API
 * This replaces signed URLs since Replit Object Storage doesn't support them
 * @param key - Storage key (path) of the file
 * @returns Server URL to access the file
 */
export function getServerUrl(key: string): string {
  // Return a URL that points to our own API endpoint
  // The endpoint will be protected by authentication
  const encodedKey = encodeURIComponent(key);
  return `/api/onboarding/documents/${encodedKey}`;
}

/**
 * Check if a file exists in object storage
 * @param key - Storage key (path) of the file
 * @returns True if file exists
 */
export async function objectExists(key: string): Promise<boolean> {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    
    const [exists] = await file.exists();
    return exists;
  } catch (error) {
    return false;
  }
}

/**
 * Upload a file to PUBLIC directory in object storage (for logos, assets, etc.)
 * @param publicPath - Path within public directory (e.g., 'logos/org-2/logo.png')
 * @param data - File buffer or string data
 * @param contentType - MIME type of the file
 */
export async function uploadPublicFile(
  publicPath: string,
  data: Buffer | string,
  contentType: string = 'application/octet-stream'
): Promise<void> {
  try {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) {
      throw new Error('DEFAULT_OBJECT_STORAGE_BUCKET_ID not configured');
    }
    
    const fullPath = `public/${publicPath}`;
    
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    
    await file.save(data, {
      contentType,
      metadata: {
        uploadedAt: new Date().toISOString(),
        isPublic: 'true',
      }
    });
    
    console.log(`[ObjectStorage] Uploaded public file: ${fullPath}`);
  } catch (error: any) {
    console.error(`[ObjectStorage] Public upload failed for ${publicPath}:`, error);
    throw new Error(`Failed to upload public file: ${error.message}`);
  }
}
