import { Router, type Request, type Response } from "express";
import { db } from "../db";
import { 
  driverOnboardingSessions, 
  driverDocuments, 
  drivers,
  vehicleOnboardingSessions,
  vehicleDocuments,
  insertDriverOnboardingSessionSchema,
  insertDriverDocumentSchema,
  driverOnboardingDraftSchema 
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { getGeminiService } from "../services/gemini-ai-service";
import { uploadToObjectStorage, getObjectUrl, deleteObject, getServerUrl } from "../services/object-storage-service";
import multer from "multer";
import { nanoid } from "nanoid";
import { z } from "zod";

const createSessionRequestSchema = z.object({
  carrierId: z.number().optional().nullable(),
});

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF are allowed.'));
    }
  }
});

/**
 * POST /api/onboarding/sessions
 * Create a new driver onboarding session
 */
router.post("/sessions", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const validation = createSessionRequestSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors 
      });
    }

    const sessionId = nanoid(16);
    
    const [session] = await db.insert(driverOnboardingSessions).values({
      sessionId,
      dispatcherId: req.session.userId,
      carrierId: validation.data.carrierId || null,
      status: "uploading",
      structuredDraft: {},
      conversationHistory: [],
    }).returning();

    console.log(`[Onboarding] Created session ${sessionId} by dispatcher #${req.session.userId}`);

    return res.status(201).json({
      sessionId: session.sessionId,
      status: session.status,
      createdAt: session.createdAt,
    });
  } catch (error: any) {
    console.error("[Onboarding] Error creating session:", error);
    return res.status(500).json({ error: "Failed to create onboarding session" });
  }
});

/**
 * GET /api/onboarding/sessions/:sessionId
 * Get session status and data
 */
router.get("/sessions/:sessionId", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const documents = await db.select()
      .from(driverDocuments)
      .where(eq(driverDocuments.sessionId, session.id));

    const documentsWithUrls = documents.map((doc) => {
      const fileUrl = getServerUrl(doc.storageKey);
      return {
        id: doc.id,
        documentType: doc.documentType,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        fileType: doc.mimeType,
        fileUrl,
        uploadedAt: doc.uploadedAt,
        verified: doc.verified,
      };
    });

    return res.json({
      sessionId: session.sessionId,
      status: session.status,
      structuredDraft: session.structuredDraft || {},
      conversationHistory: session.conversationHistory || [],
      documents: documentsWithUrls,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    });
  } catch (error: any) {
    console.error("[Onboarding] Error fetching session:", error);
    return res.status(500).json({ error: "Failed to fetch session" });
  }
});

/**
 * POST /api/onboarding/sessions/:sessionId/upload
 * Upload driver documents (multipart/form-data)
 */
router.post("/sessions/:sessionId/upload", upload.array('documents', 5), async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No documents provided" });
    }

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.status !== "uploading") {
      return res.status(400).json({ error: "Session is not in uploading state" });
    }

    const uploadedDocuments = [];

    for (const file of files) {
      const documentType = req.body[`documentType_${file.originalname}`] || 'cdl';
      const storageKey = `driver-onboarding/${sessionId}/${nanoid(8)}_${file.originalname}`;

      try {
        await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);

        const [doc] = await db.insert(driverDocuments).values({
          sessionId: session.id,
          documentType,
          storageKey,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          verified: false,
        }).returning();

        const fileUrl = getServerUrl(doc.storageKey);

        uploadedDocuments.push({
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          fileType: doc.mimeType,
          fileUrl,
          uploadedAt: doc.uploadedAt,
        });

        console.log(`[Onboarding] Uploaded document ${file.originalname} for session ${sessionId}`);
      } catch (uploadError: any) {
        console.error(`[Onboarding] Failed to upload ${file.originalname}:`, uploadError);
      }
    }

    if (uploadedDocuments.length === 0) {
      return res.status(500).json({ error: "Failed to upload any documents" });
    }

    return res.status(201).json({
      message: `Successfully uploaded ${uploadedDocuments.length} document(s)`,
      documents: uploadedDocuments,
    });
  } catch (error: any) {
    console.error("[Onboarding] Error uploading documents:", error);
    return res.status(500).json({ error: "Failed to upload documents" });
  }
});

/**
 * POST /api/onboarding/sessions/:sessionId/analyze
 * Trigger AI analysis of uploaded documents
 */
router.post("/sessions/:sessionId/analyze", async (req: Request, res: Response) => {
  const { sessionId } = req.params;
  
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const documents = await db.select()
      .from(driverDocuments)
      .where(eq(driverDocuments.sessionId, session.id));

    if (documents.length === 0) {
      return res.status(400).json({ error: "No documents uploaded yet" });
    }

    await db.update(driverOnboardingSessions)
      .set({ status: "analyzing", updatedAt: new Date() })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Onboarding] Analyzing ${documents.length} documents for session ${sessionId}`);

    const documentData = [];
    
    for (const doc of documents) {
      try {
        const buffer = await getObjectUrl(doc.storageKey);
        const base64 = buffer.toString('base64');
        
        documentData.push({
          base64Image: base64,
          mimeType: doc.mimeType || 'image/jpeg',
          documentType: doc.documentType,
        });
      } catch (error: any) {
        console.error(`[Onboarding] Failed to retrieve document ${doc.id}:`, error);
      }
    }

    if (documentData.length === 0) {
      await db.update(driverOnboardingSessions)
        .set({ status: "uploading", updatedAt: new Date() })
        .where(eq(driverOnboardingSessions.id, session.id));
      
      return res.status(500).json({ error: "Failed to retrieve documents for analysis" });
    }

    const gemini = getGeminiService();
    let hints = session.structuredDraft as any || {};
    let isSupplementMode = false;
    let existingDriverData: any = null;

    if (session.driverId) {
      isSupplementMode = true;
      const [driver] = await db.select()
        .from(drivers)
        .where(eq(drivers.id, session.driverId))
        .limit(1);

      if (driver) {
        existingDriverData = {
          firstName: driver.firstName,
          lastName: driver.lastName,
          email: driver.email,
          phone: driver.phone,
          licenseNumber: driver.licenseNumber,
          licenseState: driver.licenseState,
          licenseClass: driver.licenseClass,
          licenseExpiryDate: driver.licenseExpiry?.toISOString(),
          dateOfBirth: driver.dateOfBirth?.toISOString(),
          address: driver.address,
          city: driver.city,
          state: driver.state,
          zipCode: driver.zipCode,
          dotMedicalExpiry: driver.dotMedicalExpiry?.toISOString(),
        };
        hints = { ...existingDriverData, ...hints };
      }
    }
    
    const analysis = await gemini.analyzeDriverDocuments(documentData, hints);

    const finalExtractedData = isSupplementMode && existingDriverData
      ? { ...existingDriverData, ...analysis.extractedData }
      : analysis.extractedData;

    const aiMessage = isSupplementMode
      ? "I've analyzed the supplemental documents and extracted updated information:"
      : "I've analyzed the documents and extracted the following information:";

    await db.update(driverOnboardingSessions)
      .set({
        status: "confirming",
        structuredDraft: finalExtractedData,
        conversationHistory: [
          ...(session.conversationHistory as any[] || []),
          {
            role: "ai",
            message: aiMessage,
            timestamp: new Date().toISOString(),
            data: {
              mode: isSupplementMode ? "supplement" : "create",
              extractedFields: Object.keys(analysis.extractedData).length,
              missingFields: analysis.missingFields.length,
              averageConfidence: Object.values(analysis.confidence).reduce((a, b) => a + b, 0) / Object.values(analysis.confidence).length,
            }
          }
        ],
        updatedAt: new Date(),
      })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Onboarding] AI analysis complete for session ${sessionId} (${isSupplementMode ? 'supplement' : 'create'} mode)`);

    return res.json({
      message: isSupplementMode ? "Supplemental document analysis complete" : "Document analysis complete",
      mode: isSupplementMode ? "supplement" : "create",
      extractedData: analysis.extractedData,
      existingData: existingDriverData,
      mergedData: finalExtractedData,
      confidence: analysis.confidence,
      missingFields: analysis.missingFields,
      warnings: analysis.warnings,
    });
  } catch (error: any) {
    console.error("[Onboarding] Error during analysis:", error);
    
    await db.update(driverOnboardingSessions)
      .set({ status: "uploading", updatedAt: new Date() })
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId!)
        )
      );

    return res.status(500).json({ 
      error: "Failed to analyze documents", 
      details: error.message 
    });
  }
});

/**
 * PATCH /api/onboarding/sessions/:sessionId
 * Update draft data (manual corrections from dispatcher)
 */
router.patch("/sessions/:sessionId", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;
    const updates = req.body;

    const validation = driverOnboardingDraftSchema.safeParse(updates);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid data", 
        details: validation.error.errors 
      });
    }

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const mergedData = {
      ...(session.structuredDraft as any || {}),
      ...updates,
    };

    await db.update(driverOnboardingSessions)
      .set({
        structuredDraft: mergedData,
        conversationHistory: [
          ...(session.conversationHistory as any[] || []),
          {
            role: "dispatcher",
            message: "Updated driver information",
            timestamp: new Date().toISOString(),
            data: { updatedFields: Object.keys(updates) }
          }
        ],
        updatedAt: new Date(),
      })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Onboarding] Updated draft data for session ${sessionId}`);

    return res.json({
      message: "Draft data updated successfully",
      structuredDraft: mergedData,
    });
  } catch (error: any) {
    console.error("[Onboarding] Error updating draft:", error);
    return res.status(500).json({ error: "Failed to update draft data" });
  }
});

/**
 * POST /api/onboarding/sessions/:sessionId/confirm
 * Confirm and create driver profile
 */
router.post("/sessions/:sessionId/confirm", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;
    const { carrierId } = req.body;

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.status !== "confirming") {
      return res.status(400).json({ error: "Session must be in confirming state" });
    }

    const draft = session.structuredDraft as any || {};

    if (!draft.firstName || !draft.lastName || !draft.licenseNumber) {
      return res.status(400).json({ 
        error: "Missing required fields", 
        required: ["firstName", "lastName", "licenseNumber"] 
      });
    }

    const [newDriver] = await db.insert(drivers).values({
      firstName: draft.firstName,
      lastName: draft.lastName,
      email: draft.email || null,
      phone: draft.phone || null,
      carrierId: carrierId || null,
      licenseNumber: draft.licenseNumber,
      licenseState: draft.licenseState || null,
      licenseClass: draft.licenseClass || null,
      licenseExpiry: draft.licenseExpiryDate ? new Date(draft.licenseExpiryDate) : null,
      dateOfBirth: draft.dateOfBirth ? new Date(draft.dateOfBirth) : null,
      address: draft.address || null,
      city: draft.city || null,
      state: draft.state || null,
      zipCode: draft.zipCode || null,
      dotMedicalExpiry: draft.dotMedicalExpiry ? new Date(draft.dotMedicalExpiry) : null,
      status: "active",
      totalTrips: 0,
      completedTrips: 0,
      rating: 5.0,
    }).returning();

    await db.update(driverDocuments)
      .set({ driverId: newDriver.id })
      .where(eq(driverDocuments.sessionId, session.id));

    await db.update(driverOnboardingSessions)
      .set({
        status: "completed",
        createdDriverId: newDriver.id,
        conversationHistory: [
          ...(session.conversationHistory as any[] || []),
          {
            role: "system",
            message: `Driver profile created successfully: ${newDriver.firstName} ${newDriver.lastName}`,
            timestamp: new Date().toISOString(),
            data: { driverId: newDriver.id }
          }
        ],
        updatedAt: new Date(),
      })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Onboarding] Created driver #${newDriver.id} from session ${sessionId}`);

    return res.status(201).json({
      message: "Driver profile created successfully",
      driver: {
        id: newDriver.id,
        firstName: newDriver.firstName,
        lastName: newDriver.lastName,
        email: newDriver.email,
        phone: newDriver.phone,
        licenseNumber: newDriver.licenseNumber,
        status: newDriver.status,
      },
    });
  } catch (error: any) {
    console.error("[Onboarding] Error creating driver:", error);
    return res.status(500).json({ 
      error: "Failed to create driver profile", 
      details: error.message 
    });
  }
});

/**
 * GET /api/onboarding/documents/:storageKey
 * Get a document file (requires authentication)
 */
router.get("/documents/:storageKey(*)", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const storageKey = decodeURIComponent(req.params.storageKey);

    // Security check: ensure the file belongs to a session owned by this dispatcher
    const keyParts = storageKey.split('/');
    if (keyParts.length < 2 || keyParts[0] !== 'driver-onboarding') {
      return res.status(403).json({ error: "Access denied" });
    }

    const sessionId = keyParts[1];
    
    // Verify ownership
    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Get the file from object storage
    const buffer = await getObjectUrl(storageKey);
    
    // Determine content type from file extension
    const fileName = keyParts[keyParts.length - 1];
    let contentType = 'application/octet-stream';
    
    if (fileName.endsWith('.pdf')) {
      contentType = 'application/pdf';
    } else if (fileName.match(/\.(jpg|jpeg)$/i)) {
      contentType = 'image/jpeg';
    } else if (fileName.endsWith('.png')) {
      contentType = 'image/png';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  } catch (error: any) {
    console.error("[Onboarding] Error retrieving document:", error);
    return res.status(500).json({ error: "Failed to retrieve document" });
  }
});

/**
 * DELETE /api/onboarding/sessions/:sessionId
 * Cancel and clean up onboarding session
 */
router.delete("/sessions/:sessionId", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const documents = await db.select()
      .from(driverDocuments)
      .where(eq(driverDocuments.sessionId, session.id));

    for (const doc of documents) {
      try {
        await deleteObject(doc.storageKey);
      } catch (error: any) {
        console.error(`[Onboarding] Failed to delete object ${doc.storageKey}:`, error);
      }
    }

    await db.delete(driverDocuments)
      .where(eq(driverDocuments.sessionId, session.id));

    await db.update(driverOnboardingSessions)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Onboarding] Cancelled session ${sessionId}`);

    return res.json({ message: "Session cancelled and cleaned up" });
  } catch (error: any) {
    console.error("[Onboarding] Error cancelling session:", error);
    return res.status(500).json({ error: "Failed to cancel session" });
  }
});

/**
 * POST /api/onboarding/universal/upload-and-analyze
 * Universal endpoint that:
 * 1. Accepts document uploads
 * 2. Uses AI to classify document type (driver vs vehicle)
 * 3. Creates appropriate onboarding session
 * 4. Analyzes documents and extracts data
 */
router.post("/universal/upload-and-analyze", upload.array('documents', 5), async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No documents provided" });
    }

    console.log(`[Universal Onboarding] Received ${files.length} documents for classification`);

    // Step 1: Convert files to base64 for Gemini classification
    const documentsForClassification = files.map(file => ({
      base64Image: file.buffer.toString('base64'),
      mimeType: file.mimetype,
      fileName: file.originalname
    }));

    // Step 2: Classify documents using Gemini AI
    const geminiService = getGeminiService();
    const classification = await geminiService.classifyDocuments(documentsForClassification);

    console.log(
      `[Universal Onboarding] Classification result: ${classification.documentType} (${classification.confidence}% confidence)`
    );
    console.log(`[Universal Onboarding] Reasoning: ${classification.reasoning}`);

    if (classification.documentType === 'unknown' || classification.confidence < 40) {
      return res.status(400).json({
        error: "Unable to determine document type",
        classification: {
          type: classification.documentType,
          confidence: classification.confidence,
          reasoning: classification.reasoning,
          detectedDocuments: classification.detectedDocuments
        },
        message: "Please upload clearer images of driver license/CDL or vehicle registration/VIN documents"
      });
    }

    // Step 3: Create appropriate onboarding session based on classification
    const sessionId = nanoid(16);
    let session;
    let sessionTable;
    let documentsTable;
    let storagePrefix;

    if (classification.documentType === 'driver') {
      [session] = await db.insert(driverOnboardingSessions).values({
        sessionId,
        dispatcherId: req.session.userId,
        carrierId: null,
        status: "analyzing",
        structuredDraft: {},
        conversationHistory: [],
      }).returning();
      sessionTable = driverOnboardingSessions;
      documentsTable = driverDocuments;
      storagePrefix = 'driver-onboarding';
      console.log(`[Universal Onboarding] Created driver onboarding session ${sessionId}`);
    } else {
      [session] = await db.insert(vehicleOnboardingSessions).values({
        sessionId,
        dispatcherId: req.session.userId,
        carrierId: null,
        status: "analyzing",
        structuredDraft: {},
        conversationHistory: [],
      }).returning();
      sessionTable = vehicleOnboardingSessions;
      documentsTable = vehicleDocuments;
      storagePrefix = 'vehicle-onboarding';
      console.log(`[Universal Onboarding] Created vehicle onboarding session ${sessionId}`);
    }

    // Step 4: Upload documents to object storage
    const uploadedDocuments = [];

    for (const file of files) {
      const storageKey = `${storagePrefix}/${sessionId}/${nanoid(8)}_${file.originalname}`;

      try {
        await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);

        const [doc] = await db.insert(documentsTable).values({
          sessionId: session.id,
          documentType: classification.detectedDocuments[0] || 'unknown',
          storageKey,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          verified: false,
        }).returning();

        const fileUrl = getServerUrl(doc.storageKey);

        uploadedDocuments.push({
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          fileType: doc.mimeType,
          fileUrl,
          uploadedAt: doc.uploadedAt,
        });

        console.log(`[Universal Onboarding] Uploaded ${file.originalname} for session ${sessionId}`);
      } catch (uploadError: any) {
        console.error(`[Universal Onboarding] Failed to upload ${file.originalname}:`, uploadError);
      }
    }

    if (uploadedDocuments.length === 0) {
      return res.status(500).json({ error: "Failed to upload any documents" });
    }

    // Step 5: Analyze documents with appropriate method
    let analysisResult;

    try {
      const documentsForAnalysis = await Promise.all(
        uploadedDocuments.map(async (doc) => {
          const file = files.find(f => f.originalname === doc.fileName);
          if (!file) throw new Error(`File ${doc.fileName} not found`);

          return {
            base64Image: file.buffer.toString('base64'),
            mimeType: file.mimetype,
            documentType: doc.documentType
          };
        })
      );

      if (classification.documentType === 'driver') {
        analysisResult = await geminiService.analyzeDriverDocuments(documentsForAnalysis);
      } else {
        analysisResult = await geminiService.analyzeVehicleDocuments(documentsForAnalysis);
      }

      // Update session with extracted data
      await db.update(sessionTable)
        .set({
          status: "confirming",
          structuredDraft: analysisResult.extractedData,
          updatedAt: new Date()
        })
        .where(eq(sessionTable.id, session.id));

      console.log(`[Universal Onboarding] Analysis complete for session ${sessionId}`);
    } catch (analysisError: any) {
      console.error(`[Universal Onboarding] Analysis failed:`, analysisError);
      
      await db.update(sessionTable)
        .set({ status: "error", updatedAt: new Date() })
        .where(eq(sessionTable.id, session.id));

      return res.status(500).json({
        error: "Document analysis failed",
        details: analysisError.message,
        sessionId: session.sessionId,
        documents: uploadedDocuments
      });
    }

    // Return success with all data
    return res.status(201).json({
      sessionType: classification.documentType,
      sessionId: session.sessionId,
      classification: {
        type: classification.documentType,
        confidence: classification.confidence,
        reasoning: classification.reasoning,
        detectedDocuments: classification.detectedDocuments
      },
      documents: uploadedDocuments,
      extractedData: analysisResult.extractedData,
      confidence: analysisResult.confidence,
      missingFields: analysisResult.missingFields,
      warnings: analysisResult.warnings
    });
  } catch (error: any) {
    console.error("[Universal Onboarding] Error:", error);
    return res.status(500).json({ 
      error: "Failed to process documents",
      details: error.message 
    });
  }
});

export default router;
