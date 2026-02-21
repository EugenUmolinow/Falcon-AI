import { Router, type Request, type Response } from "express";
import { db } from "../db";
import { 
  vehicleOnboardingSessions, 
  vehicleDocuments, 
  vehicles,
  drivers,
  insertVehicleOnboardingSessionSchema,
  insertVehicleDocumentSchema,
  vehicleOnboardingDraftSchema 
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
 * POST /api/vehicle-onboarding/sessions
 * Create a new vehicle onboarding session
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
    
    const [session] = await db.insert(vehicleOnboardingSessions).values({
      sessionId,
      dispatcherId: req.session.userId,
      carrierId: validation.data.carrierId || null,
      status: "uploading",
      structuredDraft: {},
      conversationHistory: [],
    }).returning();

    console.log(`[Vehicle Onboarding] Created session ${sessionId} by dispatcher #${req.session.userId}`);

    return res.status(201).json({
      sessionId: session.sessionId,
      status: session.status,
      createdAt: session.createdAt,
    });
  } catch (error: any) {
    console.error("[Vehicle Onboarding] Error creating session:", error);
    return res.status(500).json({ error: "Failed to create onboarding session" });
  }
});

/**
 * GET /api/vehicle-onboarding/sessions/:sessionId
 * Get vehicle onboarding session details
 */
router.get("/sessions/:sessionId", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;

    const [session] = await db.select()
      .from(vehicleOnboardingSessions)
      .where(
        and(
          eq(vehicleOnboardingSessions.sessionId, sessionId),
          eq(vehicleOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const documents = await db.select()
      .from(vehicleDocuments)
      .where(eq(vehicleDocuments.sessionId, session.id))
      .orderBy(desc(vehicleDocuments.uploadedAt));

    const documentsWithUrls = documents.map(doc => ({
      id: doc.id,
      documentType: doc.documentType,
      fileName: doc.fileName,
      fileType: doc.mimeType,
      fileUrl: getServerUrl(doc.storageKey),
      uploadedAt: doc.uploadedAt,
      verified: doc.verified,
    }));

    return res.json({
      sessionId: session.sessionId,
      status: session.status,
      structuredDraft: session.structuredDraft,
      documents: documentsWithUrls,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      createdVehicleId: session.createdVehicleId,
      assignedDriverId: session.assignedDriverId,
    });
  } catch (error: any) {
    console.error("[Vehicle Onboarding] Error fetching session:", error);
    return res.status(500).json({ error: "Failed to fetch session" });
  }
});

/**
 * POST /api/vehicle-onboarding/sessions/:sessionId/upload
 * Upload vehicle documents to a session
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
      .from(vehicleOnboardingSessions)
      .where(
        and(
          eq(vehicleOnboardingSessions.sessionId, sessionId),
          eq(vehicleOnboardingSessions.dispatcherId, req.session.userId)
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
      const documentType = req.body[`documentType_${file.originalname}`] || 'registration';
      const storageKey = `vehicle-onboarding/${sessionId}/${nanoid(8)}_${file.originalname}`;

      try {
        await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);

        const [doc] = await db.insert(vehicleDocuments).values({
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

        console.log(`[Vehicle Onboarding] Uploaded document ${file.originalname} for session ${sessionId}`);
      } catch (uploadError: any) {
        console.error(`[Vehicle Onboarding] Failed to upload ${file.originalname}:`, uploadError);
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
    console.error("[Vehicle Onboarding] Error uploading documents:", error);
    return res.status(500).json({ error: "Failed to upload documents" });
  }
});

/**
 * POST /api/vehicle-onboarding/sessions/:sessionId/analyze
 * Trigger AI analysis of uploaded vehicle documents
 */
router.post("/sessions/:sessionId/analyze", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;

    const [session] = await db.select()
      .from(vehicleOnboardingSessions)
      .where(
        and(
          eq(vehicleOnboardingSessions.sessionId, sessionId),
          eq(vehicleOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const documents = await db.select()
      .from(vehicleDocuments)
      .where(eq(vehicleDocuments.sessionId, session.id));

    if (documents.length === 0) {
      return res.status(400).json({ error: "No documents uploaded yet" });
    }

    await db.update(vehicleOnboardingSessions)
      .set({ status: "analyzing", updatedAt: new Date() })
      .where(eq(vehicleOnboardingSessions.id, session.id));

    console.log(`[Vehicle Onboarding] Analyzing ${documents.length} documents for session ${sessionId}`);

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
        console.error(`[Vehicle Onboarding] Failed to retrieve document ${doc.id}:`, error);
      }
    }

    if (documentData.length === 0) {
      await db.update(vehicleOnboardingSessions)
        .set({ status: "uploading", updatedAt: new Date() })
        .where(eq(vehicleOnboardingSessions.id, session.id));
      
      return res.status(500).json({ error: "Failed to retrieve documents for analysis" });
    }

    const gemini = getGeminiService();
    const hints = session.structuredDraft as any || {};

    const analysisResult = await gemini.analyzeVehicleDocuments(documentData, hints);

    await db.update(vehicleOnboardingSessions)
      .set({
        status: "confirming",
        structuredDraft: analysisResult.extractedData,
        updatedAt: new Date(),
      })
      .where(eq(vehicleOnboardingSessions.id, session.id));

    console.log(`[Vehicle Onboarding] Analysis complete for session ${sessionId}`);

    return res.json({
      sessionId: session.sessionId,
      status: "confirming",
      extractedData: analysisResult.extractedData,
      confidence: analysisResult.confidence,
      missingFields: analysisResult.missingFields,
      warnings: analysisResult.warnings,
    });
  } catch (error: any) {
    console.error("[Vehicle Onboarding] Error analyzing documents:", error);
    
    try {
      await db.update(vehicleOnboardingSessions)
        .set({ status: "uploading", updatedAt: new Date() })
        .where(eq(vehicleOnboardingSessions.sessionId, req.params.sessionId));
    } catch (e) {
      console.error("[Vehicle Onboarding] Failed to reset session status:", e);
    }
    
    return res.status(500).json({ 
      error: "Failed to analyze documents",
      details: error.message 
    });
  }
});

/**
 * PATCH /api/vehicle-onboarding/sessions/:sessionId
 * Update extracted vehicle data (allow dispatcher to manually correct AI results)
 */
router.patch("/sessions/:sessionId", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;

    const [session] = await db.select()
      .from(vehicleOnboardingSessions)
      .where(
        and(
          eq(vehicleOnboardingSessions.sessionId, sessionId),
          eq(vehicleOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.status !== "confirming") {
      return res.status(400).json({ error: "Session is not in confirming state" });
    }

    const currentDraft = (session.structuredDraft as any) || {};
    const updatedDraft = { ...currentDraft, ...req.body };

    await db.update(vehicleOnboardingSessions)
      .set({
        structuredDraft: updatedDraft,
        updatedAt: new Date(),
      })
      .where(eq(vehicleOnboardingSessions.id, session.id));

    console.log(`[Vehicle Onboarding] Updated session ${sessionId} with manual corrections`);

    return res.json({
      message: "Session updated successfully",
      structuredDraft: updatedDraft,
    });
  } catch (error: any) {
    console.error("[Vehicle Onboarding] Error updating session:", error);
    return res.status(500).json({ error: "Failed to update session" });
  }
});

/**
 * POST /api/vehicle-onboarding/sessions/:sessionId/confirm
 * Confirm and create vehicle profile from extracted data
 * Optionally assign a driver to the vehicle
 */
router.post("/sessions/:sessionId/confirm", async (req: Request, res: Response) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { sessionId } = req.params;
    const { assignedDriverId } = req.body; // Optional driver ID to assign

    const [session] = await db.select()
      .from(vehicleOnboardingSessions)
      .where(
        and(
          eq(vehicleOnboardingSessions.sessionId, sessionId),
          eq(vehicleOnboardingSessions.dispatcherId, req.session.userId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.status !== "confirming") {
      return res.status(400).json({ error: "Session is not in confirming state" });
    }

    const draft = session.structuredDraft as any;

    console.log(`[Vehicle Onboarding] Confirming session ${sessionId}`);
    console.log(`[Vehicle Onboarding] Draft data:`, draft);

    if (!draft || !draft.vin) {
      console.log(`[Vehicle Onboarding] Missing VIN in draft`);
      return res.status(400).json({ error: "VIN is required to create vehicle" });
    }

    // Validate draft data
    const validation = vehicleOnboardingDraftSchema.safeParse(draft);
    if (!validation.success) {
      console.log(`[Vehicle Onboarding] Validation failed:`, validation.error.errors);
      return res.status(400).json({ 
        error: "Invalid vehicle data",
        details: validation.error.errors 
      });
    }

    // Create vehicle
    console.log(`[Vehicle Onboarding] Creating vehicle with VIN: ${draft.vin}`);
    const [newVehicle] = await db.insert(vehicles).values({
      carrierId: session.carrierId || null,
      vin: draft.vin,
      company: draft.make && draft.model ? `${draft.make} ${draft.model}` : 'Unknown',
      makeModel: draft.make && draft.model ? `${draft.make} ${draft.model}` : null,
      year: draft.year || null,
      vehicleType: draft.vehicleType || 'cargo_van',
      payloadLbs: draft.payloadLbs || null,
      status: 'available',
      lat: 0,
      lng: 0,
      location: null,
    }).returning();

    console.log(`[Vehicle Onboarding] ✓ Created vehicle #${newVehicle.id} (${draft.make} ${draft.model})`);

    // Update session with created vehicle ID
    await db.update(vehicleOnboardingSessions)
      .set({
        status: "completed",
        createdVehicleId: newVehicle.id,
        assignedDriverId: assignedDriverId || null,
        updatedAt: new Date(),
      })
      .where(eq(vehicleOnboardingSessions.id, session.id));

    // If driver assignment requested, update driver
    if (assignedDriverId) {
      const [driver] = await db.select()
        .from(drivers)
        .where(eq(drivers.id, assignedDriverId))
        .limit(1);

      if (driver) {
        await db.update(drivers)
          .set({ 
            currentVehicleId: newVehicle.id,
            updatedAt: new Date(),
          })
          .where(eq(drivers.id, assignedDriverId));

        console.log(`[Vehicle Onboarding] Assigned vehicle #${newVehicle.id} to driver #${assignedDriverId}`);
      }
    }

    // Update documents to link to created vehicle
    await db.update(vehicleDocuments)
      .set({ vehicleId: newVehicle.id })
      .where(eq(vehicleDocuments.sessionId, session.id));

    console.log(`[Vehicle Onboarding] Created vehicle #${newVehicle.id} from session ${sessionId}`);

    return res.status(201).json({
      message: "Vehicle created successfully",
      vehicleId: newVehicle.id,
      vehicle: newVehicle,
      assignedDriver: assignedDriverId || null,
    });
  } catch (error: any) {
    console.error("[Vehicle Onboarding] Error confirming session:", error);
    return res.status(500).json({ 
      error: "Failed to create vehicle",
      details: error.message 
    });
  }
});

export default router;
