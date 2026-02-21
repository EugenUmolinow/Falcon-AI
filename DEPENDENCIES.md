# Falcon AI TMS - Detailed Dependencies Documentation

## Table of Contents
1. [Production Dependencies](#production-dependencies)
2. [Development Dependencies](#development-dependencies)
3. [Dependency Groups](#dependency-groups)
4. [Security Considerations](#security-considerations)
5. [Update Strategy](#update-strategy)

---

## Production Dependencies

### UI Framework & Styling (21 packages)

#### Joy UI (MUI v5) - Modern React UI
- **@mui/joy** (^5.0.0-beta.52) - Core UI component library
- **@mui/icons-material** (^7.3.4) - Material Design icons
- **@emotion/react** (^11.14.0) - CSS-in-JS styling
- **@emotion/styled** (^11.14.1) - Styled components API

**Purpose**: Primary UI framework providing professional, accessible components with built-in dark mode support.

#### Radix UI - Unstyled Primitives (21 packages)
Complete set of headless, accessible UI primitives:
- Accordion, Alert Dialog, Aspect Ratio, Avatar
- Checkbox, Collapsible, Context Menu, Dialog
- Dropdown Menu, Hover Card, Label, Menubar
- Navigation Menu, Popover, Progress, Radio Group
- Scroll Area, Select, Separator, Slider
- Slot, Switch, Tabs, Toast, Toggle, Toggle Group, Tooltip

**Purpose**: Flexible, accessible UI primitives for custom components. Used alongside Joy UI for specialized interactions.

#### Tailwind CSS
- **tailwindcss** (^3.4.17) - Utility-first CSS framework
- **@tailwindcss/typography** (^0.5.15) - Typography plugin
- **@tailwindcss/vite** (^4.1.3) - Vite integration
- **tailwindcss-animate** (^1.0.7) - Animation utilities
- **tw-animate-css** (^1.2.5) - Additional animations
- **tailwind-merge** (^2.6.0) - Class name merging utility
- **class-variance-authority** (^0.7.1) - Variant management
- **clsx** (^2.1.1) - Conditional class names

**Purpose**: Rapid UI development with utility classes, responsive design, and consistent styling.

---

### React Ecosystem (11 packages)

#### Core
- **react** (^18.3.1) - Core React library
- **react-dom** (^18.3.1) - React DOM rendering

#### Routing
- **wouter** (^3.3.5) - Minimalist routing library (~2KB)
  - Why: Lightweight alternative to React Router
  - Features: Hooks-based, TypeScript support, pattern matching

#### State & Data Management
- **@tanstack/react-query** (^5.60.5) - Powerful async state management
  - Features: Caching, refetching, mutations, optimistic updates
  - Why: Industry standard for server state management

#### Forms
- **react-hook-form** (^7.55.0) - Performant form library
- **@hookform/resolvers** (^3.10.0) - Validation resolver utilities
  - Why: Minimal re-renders, great DX, Zod integration

#### UI Enhancement
- **framer-motion** (^11.13.1) - Animation library
  - Purpose: Smooth page transitions, interactive animations
- **embla-carousel-react** (^8.6.0) - Carousel component
  - Purpose: Touch-friendly carousels for mobile responsiveness
- **react-day-picker** (^8.10.1) - Date picker
  - Purpose: Date selection in forms (pickup/delivery dates)
- **react-icons** (^5.4.0) - Icon library
  - Purpose: Company logos, additional icons beyond Material
- **react-resizable-panels** (^2.1.7) - Resizable layouts
  - Purpose: Split panes, adjustable sidebars

---

### Backend & Server (11 packages)

#### Core Server
- **express** (^4.21.2) - Web framework
  - Purpose: REST API, static file serving, middleware
- **cors** (^2.8.5) - CORS middleware
  - Purpose: Cross-origin requests for API access

#### Authentication & Sessions
- **express-session** (^1.18.1) - Session management
- **connect-pg-simple** (^10.0.0) - PostgreSQL session store
- **memorystore** (^1.6.7) - In-memory session store (development)
- **passport** (^0.7.0) - Authentication middleware
- **passport-local** (^1.0.0) - Local strategy (username/password)
- **bcrypt** (^6.0.0) - Password hashing
  - Security: Uses bcrypt algorithm with salt rounds

#### Real-time Communication
- **ws** (^8.18.0) - WebSocket server
  - Purpose: Real-time updates for bids, tracking, events

#### File Upload
- **multer** (^2.0.2) - Multipart/form-data parser
  - Purpose: Document uploads (driver licenses, vehicle registration)

---

### Database & ORM (3 packages)

- **@neondatabase/serverless** (^0.10.4) - Serverless PostgreSQL driver
  - Why: Optimized for serverless/edge environments
  - Features: HTTP-based, connection pooling
  
- **drizzle-orm** (^0.39.1) - TypeScript ORM
  - Why: Type-safe, performant, SQL-first
  - Features: Relations, transactions, migrations
  
- **drizzle-zod** (^0.7.0) - Zod schema generation
  - Purpose: Auto-generate Zod schemas from Drizzle tables

---

### Google Cloud & AI (6 packages)

#### AI & Machine Learning
- **@google/generative-ai** (^0.24.1) - Gemini AI SDK
  - Purpose: Document analysis, freight offer parsing, economic analysis
  - APIs: Vision (document OCR), Text (NLP, reasoning)

#### Cloud Services
- **@google-cloud/storage** (^7.17.2) - Cloud Storage client
  - Purpose: Object storage for driver/vehicle documents
  
- **google-auth-library** (^10.5.0) - Authentication library
  - Purpose: OAuth2, service account authentication
  
- **googleapis** (^164.1.0) - Google APIs client
  - Purpose: Gmail API integration for email monitoring

---

### Maps & Geolocation (4 packages)

- **@vis.gl/react-google-maps** (^1.6.1) - React Google Maps wrapper
  - Purpose: Fleet tracking, offer visualization
  - Features: Modern hooks-based API, TypeScript support

- **@mapbox/polyline** (^1.2.1) - Polyline encoding/decoding
  - Purpose: Efficient route storage and transmission
  
- **@types/google.maps** (^3.58.1) - TypeScript definitions
- **@types/mapbox__polyline** (^1.0.5) - TypeScript definitions

---

### File Upload & Management (5 packages)

- **@uppy/core** (^5.1.1) - File uploader core
- **@uppy/dashboard** (^5.0.3) - Upload UI dashboard
- **@uppy/react** (^5.1.1) - React integration
- **@uppy/aws-s3** (^5.0.2) - S3/GCS adapter
- **adm-zip** (^0.5.16) - ZIP file manipulation
  - Purpose: Document bundling, batch downloads

---

### Utilities & Validation (10 packages)

#### HTTP Client
- **axios** (^1.12.2) - Promise-based HTTP client
  - Purpose: External API calls, service communication

#### Validation
- **zod** (^3.24.2) - TypeScript-first schema validation
  - Purpose: API request/response validation, form validation
  
- **zod-validation-error** (^3.4.0) - Human-readable Zod errors
  - Purpose: User-friendly error messages

#### ID Generation
- **nanoid** (^5.1.6) - Unique ID generator
  - Purpose: Session IDs, temporary identifiers
  - Why: Smaller, URL-safe, more secure than UUID

#### Date Handling
- **date-fns** (^3.6.0) - Date utility library
  - Purpose: Date formatting, manipulation, calculations
  - Why: Modular, tree-shakeable, immutable

#### UI Utilities
- **cmdk** (^1.1.1) - Command palette component
  - Purpose: Keyboard shortcuts, quick actions
  
- **input-otp** (^1.4.2) - OTP input component
  - Purpose: Two-factor authentication (future feature)
  
- **lucide-react** (^0.453.0) - Icon library
  - Purpose: Modern, consistent icons
  
- **next-themes** (^0.4.6) - Theme management
  - Purpose: Dark/light mode switching

#### Charts
- **recharts** (^2.15.2) - React charting library
  - Purpose: Dashboard analytics, statistics visualization

#### Component Utilities
- **vaul** (^1.1.2) - Drawer component
  - Purpose: Mobile-friendly bottom sheets

---

### TypeScript Type Definitions (14 packages)

All `@types/*` packages provide TypeScript definitions for JavaScript libraries:

- **@types/bcrypt** - bcrypt types
- **@types/connect-pg-simple** - Session store types
- **@types/cors** - CORS middleware types
- **@types/dom-speech-recognition** - Web Speech API types
- **@types/express** - Express framework types
- **@types/express-session** - Session middleware types
- **@types/multer** - File upload types
- **@types/node** - Node.js runtime types
- **@types/passport** - Passport authentication types
- **@types/passport-local** - Local strategy types
- **@types/react** - React library types
- **@types/react-dom** - React DOM types
- **@types/ws** - WebSocket types

---

## Development Dependencies

### Build Tools (7 packages)

#### Vite - Frontend Build Tool
- **vite** (^5.4.20) - Next-gen frontend tooling
  - Features: Fast HMR, optimized builds, plugin system
  
- **@vitejs/plugin-react** (^4.7.0) - React plugin
  - Features: Fast Refresh, JSX transform

#### Replit Vite Plugins
- **@replit/vite-plugin-cartographer** (^0.3.1) - Import analysis
- **@replit/vite-plugin-dev-banner** (^0.1.1) - Dev mode banner
- **@replit/vite-plugin-runtime-error-modal** (^0.0.3) - Error overlay

**Note**: Replit plugins can be removed for non-Replit deployments

#### esbuild - Backend Bundler
- **esbuild** (^0.25.0) - Fast JavaScript bundler
  - Purpose: Backend code bundling for production
  - Why: 100x faster than traditional bundlers

#### TypeScript
- **typescript** (5.6.3) - TypeScript compiler
- **tsx** (^4.20.5) - TypeScript execution engine
  - Purpose: Run TS files directly in development

---

### CSS & Styling (3 packages)

- **tailwindcss** (^3.4.17) - See production dependencies
- **autoprefixer** (^10.4.20) - CSS vendor prefixing
- **postcss** (^8.4.47) - CSS transformation tool

---

### Database Tools (1 package)

- **drizzle-kit** (^0.31.4) - Drizzle CLI tools
  - Purpose: Schema migrations, introspection, push
  - Commands: `drizzle-kit push`, `drizzle-kit generate`

---

## Dependency Groups

### Critical Dependencies (Cannot remove)
1. **react** + **react-dom** - Core framework
2. **express** - Backend server
3. **@neondatabase/serverless** + **drizzle-orm** - Database
4. **@mui/joy** - Primary UI framework
5. **zod** - Validation layer
6. **bcrypt** - Security (password hashing)
7. **ws** - Real-time features

### Feature-Specific Dependencies

#### AI Features
- `@google/generative-ai` - Document analysis, email parsing
- Remove if: Not using AI onboarding or auto-dispatch

#### Maps & GPS
- `@vis.gl/react-google-maps` - Fleet tracking, route visualization
- `@mapbox/polyline` - Route encoding
- Remove if: Not using fleet tracking or offer maps

#### Gmail Integration
- `googleapis` - Gmail API client
- `google-auth-library` - OAuth2 authentication
- Remove if: Not monitoring broker emails

#### Object Storage
- `@google-cloud/storage` - GCS integration
- `@uppy/*` packages - File upload UI
- Remove if: Not storing driver/vehicle documents

#### Charts & Analytics
- `recharts` - Dashboard charts
- Remove if: Not using analytics dashboard

---

## Security Considerations

### High-Risk Dependencies
Monitor these for security vulnerabilities:

1. **bcrypt** - Password hashing
   - Keep updated for security patches
   - Use bcrypt rounds: 10-12

2. **express-session** - Session management
   - Secure configuration required
   - Use PostgreSQL store in production

3. **passport** - Authentication
   - Follow security best practices
   - Keep strategies updated

4. **multer** - File uploads
   - Validate file types
   - Limit file sizes
   - Sanitize filenames

### Audit Commands
```bash
# Check for vulnerabilities
npm audit

# Fix automatically (if possible)
npm audit fix

# Force fix (breaking changes possible)
npm audit fix --force

# Manual review
npm audit --json > audit-report.json
```

---

## Update Strategy

### Semantic Versioning
- **Major** (1.x.x → 2.x.x): Breaking changes
- **Minor** (x.1.x → x.2.x): New features (backward compatible)
- **Patch** (x.x.1 → x.x.2): Bug fixes

### Update Frequency
1. **Security patches**: Immediately
2. **Minor updates**: Monthly
3. **Major updates**: Quarterly (with testing)

### Safe Update Process
```bash
# 1. Check outdated packages
npm outdated

# 2. Update patch versions (safest)
npm update

# 3. Update specific package
npm install package-name@latest

# 4. Update all dependencies (risky)
npx npm-check-updates -u
npm install

# 5. Test thoroughly
npm run build
npm run check
npm test

# 6. Commit and deploy
git commit -am "Update dependencies"
```

### Breaking Changes to Watch

#### React 19 (Future)
- Watch for: Q1 2026
- Breaking: Server Components, new hooks
- Action: Wait for ecosystem compatibility

#### Drizzle ORM
- Minor versions can have breaking changes
- Always test migrations in development first

#### Vite 6
- Watch for: 2025
- Breaking: Plugin API changes
- Action: Check Replit plugins compatibility

### Dependency Lock
Use `package-lock.json` to ensure reproducible builds:
```bash
# Install exact versions
npm ci

# Update lock file
npm install
```

---

## Optional Dependencies

### bufferutil (^4.0.8)
- Purpose: WebSocket performance optimization
- Optional: Yes (ws works without it)
- Install: Automatically on supported platforms

---

## Removal Guide

### Safe to Remove (Feature-dependent)

If not using AI features:
```bash
npm uninstall @google/generative-ai
```

If not using maps:
```bash
npm uninstall @vis.gl/react-google-maps @mapbox/polyline @types/google.maps @types/mapbox__polyline
```

If not using Gmail:
```bash
npm uninstall googleapis google-auth-library
```

If not using object storage:
```bash
npm uninstall @google-cloud/storage @uppy/core @uppy/dashboard @uppy/react @uppy/aws-s3 adm-zip
```

If not using charts:
```bash
npm uninstall recharts
```

### Replit-Specific (Remove for non-Replit)
```bash
npm uninstall \
  @replit/vite-plugin-cartographer \
  @replit/vite-plugin-dev-banner \
  @replit/vite-plugin-runtime-error-modal
```

Then update `vite.config.ts` to remove plugin references.

---

## Alternative Dependencies

### Potential Replacements

#### UI Framework
Current: Joy UI (@mui/joy)
Alternatives:
- shadcn/ui - More customizable
- Chakra UI - Different design system
- Mantine - Rich component set

#### ORM
Current: Drizzle ORM
Alternatives:
- Prisma - More features, heavier
- TypeORM - Decorator-based
- Kysely - Query builder

#### Routing
Current: wouter
Alternatives:
- React Router - More features
- TanStack Router - Type-safe

#### State Management
Current: TanStack Query
Alternatives:
- SWR - Simpler API
- Redux Toolkit - More control
- Zustand - Lightweight

---

## License Compliance

All dependencies are MIT-licensed or compatible permissive licenses (Apache 2.0, BSD).

Notable licenses:
- **React**: MIT
- **Express**: MIT
- **PostgreSQL**: PostgreSQL License (similar to MIT)
- **Google Cloud**: Apache 2.0
- **Radix UI**: MIT
- **Tailwind CSS**: MIT

No GPL or restrictive licenses present.

---

**Last Updated**: November 3, 2025
**Total Production Dependencies**: 102
**Total Development Dependencies**: 27
**Total Optional Dependencies**: 1
