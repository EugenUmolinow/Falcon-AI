import { Router } from 'express';
import { objectStorageClient } from '../objectStorage';

const router = Router();

/**
 * GET /api/object-storage/public/*
 * Serve public files from Object Storage (e.g., organization logos)
 */
router.get('/public/*', async (req: any, res) => {
  try {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) {
      return res.status(500).json({ error: 'Object storage not configured' });
    }

    // Extract path after /public/
    const filePath = req.params[0] as string; // Captures everything after /public/
    const fullPath = `public/${filePath}`;

    console.log(`[Object Storage] Serving public file: ${fullPath}`);

    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);

    // Check if file exists
    const [exists] = await file.exists();
    if (!exists) {
      console.log(`[Object Storage] File not found: ${fullPath}`);
      return res.status(404).json({ error: 'File not found' });
    }

    // Get metadata for content type
    const [metadata] = await file.getMetadata();
    const contentType = metadata.contentType || 'application/octet-stream';

    // Set headers for caching
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
    });

    // Stream file to response
    const stream = file.createReadStream();
    stream.on('error', (err) => {
      console.error('[Object Storage] Stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error streaming file' });
      }
    });
    stream.pipe(res);
  } catch (error: any) {
    console.error('[Object Storage] Error serving public file:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to serve file' });
    }
  }
});

export default router;
