# Falcon AI TMS Design Guidelines

## Design Approach: Joy UI System with Enterprise Customization

**Framework**: Joy UI (Material Design variant) with professional logistics-focused customization
**Reference Inspiration**: Linear (clean data presentation), Notion (information hierarchy), modern SaaS dashboards
**Core Principle**: Professional, data-centric design optimizing for logistics workflow efficiency

## Color System

**Primary Palette (HSL format)**:
- Primary Blue: 207 70% 48% (#1976d2) - Navigation, primary actions, headers
- Primary Dark: 207 70% 38% - Hover states, emphasis
- Primary Light: 207 70% 88% - Backgrounds, subtle highlights

**Accent Palette**:
- Orange: 17 100% 60% (#ff6b35) - Critical alerts, urgent actions, notifications
- Use sparingly for high-priority items only

**Neutral Palette**:
- Background: 0 0% 98% (light mode) / 220 15% 12% (dark mode)
- Surface: 0 0% 100% (light) / 220 15% 16% (dark)
- Border: 220 10% 88% (light) / 220 10% 25% (dark)
- Text Primary: 220 15% 20% (light) / 0 0% 95% (dark)
- Text Secondary: 220 10% 50% (light) / 220 5% 65% (dark)

**Status Colors**:
- Success (Completed): 142 71% 45%
- Warning (In Progress): 38 92% 50%
- Error (Cancelled): 0 84% 60%
- Info (New): 199 89% 48%

## Typography

**Font Stack**: Inter (Google Fonts)
- Headings: Inter 600-700 (Semibold-Bold)
- Body: Inter 400-500 (Regular-Medium)
- Data/Tables: Inter 400 with tabular-nums

**Scale**:
- Display: text-4xl (36px) - Dashboard titles
- H1: text-3xl (30px) - Page headers
- H2: text-2xl (24px) - Section headers
- H3: text-xl (20px) - Card headers
- Body Large: text-base (16px) - Primary content
- Body: text-sm (14px) - Table content, descriptions
- Caption: text-xs (12px) - Metadata, timestamps

## Layout System

**Spacing Units**: Consistently use 4, 8, 12, 16, 24, 32, 48px (Tailwind: 1, 2, 3, 4, 6, 8, 12)
- Component padding: p-4 to p-6
- Section gaps: gap-6 to gap-8
- Page margins: px-6 md:px-8 lg:px-12

**Grid System**:
- Desktop: 12-column grid with max-w-7xl container
- Tablet: 8-column grid
- Mobile: Single column, full-width cards

**Breakpoints**:
- Mobile: 640px (sm)
- Tablet: 768px (md)
- Desktop: 1024px (lg)
- Wide: 1280px (xl)

## Component Library

**Navigation**:
- AppBar: Fixed height (64px), white/dark surface with primary blue logo area, subtle shadow
- Sidebar: 240px width (desktop), collapsible to 64px icon-only, full overlay on mobile
- Navigation items: Clean list with icons, hover states using primary blue at 10% opacity

**Data Display**:
- Tables: Zebra striping (subtle 2% background difference), sticky headers, row hover at 5% opacity
- Cards: Rounded corners (8px), subtle shadow, white/surface background, clear information hierarchy
- Status Badges: Pill-shaped (fully rounded), use status colors, small text (12px), medium weight

**Forms & Inputs**:
- Input fields: Joy UI standard with primary blue focus ring, clear labels above inputs
- Search: Prominent with icon, debounced, 16px text, full-width on mobile
- Buttons: Primary (filled blue), Secondary (outlined), sizes md (default) and sm for tables

**Feedback**:
- Loading: Joy Skeleton in soft grey (220 10% 90%)
- Empty States: Centered layout, muted icon (48px), heading + description, optional action button
- Notifications: Top-right toast style, auto-dismiss, use appropriate status colors

## Layout Patterns

**Dashboard Page**:
- Header with title + action buttons (right-aligned)
- Metrics cards grid (2-4 columns): compact height, icon + number + label, subtle borders
- Main content area: Tables or lists with filters above, pagination below
- Spacing: 24px between major sections

**Data Table Layout**:
- Toolbar: Search (left) + Filters/Actions (right), 16px bottom margin
- Table: Full-width, sticky header, max-height with scroll for long lists
- Pagination: Bottom-right, showing "X-Y of Z items"

**Detail Pages**:
- Breadcrumb navigation (top)
- Split layout: Main content (70%) + Sidebar info panel (30%)
- Section cards with clear headers and dividers

## Responsive Behavior

**Desktop (>1024px)**:
- Sidebar always visible (240px)
- Multi-column layouts for cards and metrics
- Tables show all columns

**Tablet (768-1024px)**:
- Sidebar collapsible with toggle button
- 2-column grids for cards
- Hide less critical table columns

**Mobile (<768px)**:
- Sidebar as full-screen overlay
- Single-column layouts
- Tables show only essential columns, horizontal scroll for full data
- Stacked forms

## Accessibility & Polish

- Maintain AA contrast ratios (4.5:1 for text)
- Focus indicators: 2px primary blue ring with 2px offset
- Dark mode: Consistent with reduced contrast for comfort (use darker backgrounds, lighter borders)
- Form inputs: Maintain visibility in both modes with proper border contrast
- Interactive states: Subtle hover (5% opacity overlay), active (10% opacity)
- Minimal animations: Smooth transitions (200ms ease) for state changes only, no decorative motion

## Key Principles

1. **Data First**: Information hierarchy optimized for scanning and quick decision-making
2. **Professional Aesthetics**: Clean, trustworthy, enterprise-grade visual language
3. **Efficient Workflows**: Reduce clicks, prominent CTAs, logical grouping
4. **Consistency**: Strict adherence to spacing, color, and component patterns across all pages
5. **Scalability**: Design accommodates growth in data volume and feature complexity