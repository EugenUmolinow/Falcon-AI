import { objectStorageClient } from "../objectStorage";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Upload organization logo to public Object Storage
 * Usage: tsx server/scripts/upload-logo.ts
 */
async function uploadLogo() {
  try {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) {
      throw new Error('DEFAULT_OBJECT_STORAGE_BUCKET_ID not configured');
    }

    // Read REDMAX logo from attached_assets
    const logoPath = join(process.cwd(), 'attached_assets', 'REDMAX logo_1764152142659.png');
    const logoData = readFileSync(logoPath);

    // Upload to public/logos/org-2/logo.png
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file('public/logos/org-2/logo.png');

    await file.save(logoData, {
      contentType: 'image/png',
      metadata: {
        uploadedAt: new Date().toISOString(),
        organizationId: '2',
        uploadedBy: 'system',
      }
    });

    // Use server URL (public access prevention is enabled on bucket)
    const serverUrl = `/api/object-storage/public/logos/org-2/logo.png`;
    
    console.log(`✓ Logo uploaded successfully!`);
    console.log(`  Path: public/logos/org-2/logo.png`);
    console.log(`  Server URL: ${serverUrl}`);
    console.log(`\nUse this URL in the database for Organization #2's logo_url field.`);
    
    return serverUrl;
  } catch (error: any) {
    console.error('✗ Upload failed:', error.message);
    process.exit(1);
  }
}

uploadLogo();
