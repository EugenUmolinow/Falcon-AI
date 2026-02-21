import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import session from "express-session";
import createMemoryStore from "memorystore";
import connectPgSimple from "connect-pg-simple";
import path from "path";
import { db } from "./db";
import { registerRoutes } from "./routes";
import { setupVite, log } from "./vite";
import { initWebSocketServer } from "./websocket";

export { broadcastEvent } from "./websocket-utils";

const MemoryStore = createMemoryStore(session);
const PgStore = connectPgSimple(session);

// Static files in server/public/ are served in production mode

// Production environment validation
if (process.env.NODE_ENV === "production") {
  if (!process.env.SESSION_SECRET) {
    console.error("FATAL: SESSION_SECRET must be set in production environment");
    console.error("Set it in deployment secrets before deploying");
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.error("FATAL: DATABASE_URL must be set in production environment");
    console.error("Set it in deployment secrets before deploying");
    process.exit(1);
  }
} else {
  // Development warnings
  if (!process.env.SESSION_SECRET) {
    console.warn("WARNING: SESSION_SECRET not set. Using insecure default for development only!");
  }
}

const app = express();

// Trust proxy for Replit deployments (Google Frontend)
// Required for secure cookies to work correctly behind reverse proxy
app.set('trust proxy', 1);

// CORS configuration for mobile driver app and production deployments
// Allow requests from mobile PWA, dev, and production backends
const allowedOrigins = [
  'https://falcon-drive.replit.app',
  'https://falcontmc.ai',  // Custom domain
  /^https:\/\/.*\.replit\.dev$/,  // Development
  /^https:\/\/.*\.replit\.app$/,  // Production deployments
  'http://127.0.0.1:5000', // For screenshot service
  'http://localhost:5000',
];

app.use(cors({
  origin: (origin, callback) => {
    console.log('[CORS] Request from origin:', origin || 'same-origin');
    
    if (!origin) {
      return callback(null, true);
    }
    
    const isAllowed = allowedOrigins.some(allowed => {
      if (typeof allowed === 'string') {
        return allowed === origin;
      }
      return allowed.test(origin);
    });
    
    if (isAllowed) {
      console.log('[CORS] ✓ Allowed origin:', origin);
      callback(null, true);
    } else {
      console.log('[CORS] ✗ Blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Use PostgreSQL session store in production, MemoryStore in development
const sessionStore = process.env.NODE_ENV === "production"
  ? new PgStore({
      conObject: {
        connectionString: process.env.DATABASE_URL!,
      },
      createTableIfMissing: true,
    })
  : new MemoryStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    });

app.use(
  session({
    secret: process.env.SESSION_SECRET || "insecure-dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      httpOnly: true,
      // Replit uses HTTPS for all deployments, but internally routes via HTTP proxy
      // Always set secure: true for production to protect cookies
      secure: process.env.NODE_ENV === "production",
      // Use 'none' for production to allow cross-origin requests from different subdomains
      // This is required because Replit deployments may have different domains
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  })
);

// Health check endpoint - responds immediately for deployment verification
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: Date.now() });
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Initialize WebSocket server
  initWebSocketServer(server);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Express error handler:", err);
    res.status(status).json({ message });
  });

  // Development: use Vite dev server. Production: serve static from dist/public
  const isProduction = process.env.NODE_ENV === 'production' || process.env.REPLIT_DEPLOYMENT;
  if (!isProduction) {
    await setupVite(app, server);
  } else {
    const buildPath = path.resolve(import.meta.dirname, '..', 'dist', 'public');
    log(`Serving static files from: ${buildPath}`);
    app.use(express.static(buildPath, { maxAge: '1h', etag: true }));
    app.use('*', (_req, res) => {
      res.sendFile(path.resolve(buildPath, 'index.html'));
    });
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    // Log immediately that server is ready for health checks
    console.log(`[Server] ✓ READY - Listening on port ${port}`);
    console.log(`[Server] ✓ Health check endpoint available at /health`);
    log(`serving on port ${port}`);
    
    // Start background services in next tick to ensure health check responds first
    process.nextTick(() => {
      startBackgroundServices();
    });
  });

  // Background services startup - runs after server is confirmed listening
  async function startBackgroundServices() {
    console.log('[Server] Starting background services...');
    
    // GPS sync service - start immediately (non-blocking)
    try {
      const { gpsSyncService } = await import('./services/gps-sync');
      gpsSyncService.startAutoSync();
      log('✓ GPS Sync Service started');
    } catch (error) {
      console.error('[Server] GPS sync service failed:', error);
    }

    // Unit Status Cleanup job - start immediately (non-blocking)
    try {
      const { startStatusCleanupJob } = await import('./services/unit-status-cleanup');
      startStatusCleanupJob();
      log('✓ Unit Status Cleanup job started');
    } catch (error) {
      console.error('[Server] Unit Status Cleanup failed:', error);
    }

    // Event simulator - development only
    if (!process.env.REPLIT_DEPLOYMENT) {
      try {
        const { startEventSimulator } = await import('./event-simulator');
        startEventSimulator();
        log('✓ Event simulator started (dev mode)');
      } catch (error) {
        console.error('[Server] Event simulator failed:', error);
      }
    }

    // Email monitoring - 10 second interval for fast offer posting
    try {
      const { startEmailMonitoring } = await import('./services/email-monitor');
      await startEmailMonitoring(10000); // 10 seconds for instant load posting
      log('✓ Email monitoring started');
    } catch (error) {
      log('Email monitoring failed to start (Gmail not connected?)');
    }

    // Auto-seed tracking data if empty
    try {
      const { orders } = await import('../shared/schema');
      const existingOrders = await db.select().from(orders).limit(1);
      if (existingOrders.length === 0) {
        log('No tracking data found. Seeding virtual deliveries...');
        const { seedTrackingData } = await import('./seed-tracking-data');
        await seedTrackingData();
        log('✓ Tracking data seeded');
      }
    } catch (error) {
      console.error('[Server] Tracking data seed failed:', error);
    }

    console.log('[Server] ✓ All background services initialized');
  }

  server.on('error', (error: any) => {
    console.error('Server error:', error);
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use`);
    }
    process.exit(1);
  });
})().catch((error) => {
  console.error('Fatal error during server initialization:', error);
  process.exit(1);
});
