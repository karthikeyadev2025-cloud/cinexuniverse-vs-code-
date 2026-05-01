# CINEX — Master Prompt & 18-Point Architecture Plan

## Project Overview

**CINEX** is a studio-grade, security-hardened, multi-platform Film Production & Pre-visualization Ecosystem.
**Targets:** Web (Vite/React, future Next.js 16+), iOS & Android (React Native Bare CLI).
**Theme:** "Cinematic Gold & Charcoal" — `ink-950` (#050505) + `gold-400` (#D4AF37).

---

## 1. DUAL-PURPOSE MOTION LANDING PAGE (Growth Engine)

### 1.1 Visuals
- Cinematic Gold & Charcoal luxury palette (`ink-950`, `gold-50`–`gold-700`).
- Cormorant Garamond display + Inter body + Gidugu/Vemana 2000 Telugu.
- GSAP/Framer Motion 3D parallax hero, scroll-triggered reveals (`Reveal.tsx`).
- Bokeh light cursor (`BokehCursor.tsx`), lens-flare sweep, film grain overlay.

### 1.2 Organic Growth (SEO/ASO/AEO)
- SSR-ready meta tags, Open Graph & Twitter Card.
- JSON-LD: SoftwareApplication, FAQPage, Organization.
- Optimized for Google, Apple App Store / Google Play, and AI Answer Engines (Perplexity, Gemini, ChatGPT Search).
- Pre-rendered `dist/` for static deployment.

### 1.3 Interactive Layer
- Before/After Storyboard-to-4K-Motion sliders (`BeforeAfter.tsx`).
- Face-Lock identity wireframe animations (`VaultSection.tsx`).
- Bento Grid (`Bento.tsx`) of capabilities.
- On-set Crew Mode demo (`CrewMode.tsx`).

---

## 2. INFRASTRUCTURE, SECURITY & PAYMENTS

### 2.1 Universal AI Router
- Supabase Edge Function middleware that swaps providers via `ai_router_config` table.
- Supported: Gemini 2.0, Sora, Kling 3.0, Fal.ai.
- Admin UI changes provider with zero code changes.
- Fallback chains: primary → secondary → tertiary.

### 2.2 Multi-Gateway Payments
- **PhonePe** (UPI), **Razorpay** (cards/UPI/netbanking), **Stripe** (international).
- Subscription tiers: Spotlight (Free), Indie Auteur ($19), Studio Pro ($59), Studio Enterprise ($249).
- Token Top-ups for AI generation credits (a-la-carte).
- Webhook signature verification on every gateway.

### 2.3 Fortress Security
- Supabase RLS on every table — no `USING (true)` policies.
- Encrypted API key vaulting (`api_keys` table with service_role-only access).
- JWT-signed Edge Function calls.
- Per-user automatic script watermarking on export.
- Rate limiting per provider/user.

---

## 3. PRODUCTION MANAGEMENT (Studiovity Core)

### 3.1 Stripboard & Scheduling
- Drag-and-drop scene reordering.
- Auto-generated DooD (Day Out of Days) charts per cast member.
- Color coding: INT/EXT, Day/Night, location, department.

### 3.2 Budgeting
- Top-sheet financial tracker.
- Estimated vs. Actual cost analysis per line item.
- Department-level rollups.
- Multi-currency (INR/USD primary).

### 3.3 Logistics
- Digital Call Sheets with WhatsApp/SMS delivery.
- Read-Receipts per crew member.
- GPS location integration with map embeds.
- Bilingual (Telugu ↔ English) auto-translation.

### 3.4 Telugu Typography
- Native Gidugu and Vemana 2000 fonts.
- Perfect Unicode rendering for all Telugu glyphs.
- Bilingual UI toggle.

---

## 4. VISUAL BRAIN (CINEX USP)

### 4.1 Actress Vault
- Photo-based character locking via `--cref` identity injection.
- 100% facial consistency across every generated frame.
- Multiple character profiles per project; scene assignments.

### 4.2 4K Pre-Visualization
- Transform storyboard frames into 10-second video clips.
- Primary: Kling 3.0; secondary: Seedance; fallback: Fal.ai; future: Sora.
- Director camera controls: Dolly Zoom, Rack Focus, Pan, Tilt, Crane.

### 4.3 Two-Track Storyboard
- Parallel **Master** track (story arc) and **Action** track (shot-by-shot).
- Shot metadata: Lens (mm), Shot Type (ECU/CU/MS/WS/etc.), Angle, Movement.

---

## 5. SUPER ADMIN & CRM INTELLIGENCE

### 5.1 Private Route
- Path: `/super-admin`.
- Restricted to a single configured email (Supabase RLS + UI gate).
- Audit log for all admin actions.

### 5.2 Financial Center
- Real-time monitoring across PhonePe + Razorpay + Stripe.
- API Cost vs. Revenue analytics by feature.
- Profit margin tracking, MRR/ARR, churn/LTV.

### 5.3 CRM
- Onboarding captures Persona: Director, Producer, Writer, Cinematographer, Student, Crew.
- Industry focus (Telugu/Tamil/Hindi/etc.) and Location.
- CSV export for marketing campaigns.

### 5.4 Growth Tools
- Promo Code generator (percent/fixed, single/multi-use, expiry).
- SEO Manager (live metadata editor with preview).
- User Impersonation (audited).
- Pitch-Deck PDF generator.
- Global System Announcements + Kill-Switch toggles.

---

## 6. TECHNICAL ARCHITECTURE & DEPLOYMENT

### 6.1 Stack
- **Web/Admin (current):** Vite + React 18 + TypeScript + Tailwind.
- **Web/Admin (future):** Next.js 16+ for SSR/ISR.
- **Mobile:** React Native Bare CLI (no Expo) — full native modules.
- **Backend:** Supabase (Postgres + Auth + Storage + Realtime + Edge Functions).
- **Auth:** Email/password + Firebase Mobile OTP (mobile).

### 6.2 Deployment
- Static `npm run build` → `dist/` for Netlify/Vercel/Cloudflare.
- Mobile: `.aab` for Google Play, Xcode archive for App Store.
- Edge Functions deployed via Supabase MCP `deploy_edge_function`.

---

## Database Schema (Supabase)

### Phase 1 Tables (deployed)
- `profiles` — persona data, onboarding, admin flag.
- `subscriptions` — tier, status, gateway, billing cycle, token credits.
- `payment_transactions` — append-only gateway transactions.
- `projects` — film projects.
- `characters` — Actress Vault entries (photo refs, --cref prompts).
- `storyboard_frames` — two-track frames with full shot metadata.
- `video_clips` — generated pre-vis clips.
- `scripts` — screenplay documents (Fountain/FDX/plain).
- `call_sheets` — digital call sheets with delivery tracking.
- `ai_router_config` — dynamic AI provider routing.
- `api_usage_logs` — cost tracking per call.
- `promo_codes` — discount codes.
- `system_announcements` — global banners.
- `feature_flags` — kill switches.
- `live_shot_tracker` — real-time on-set state.

### Phase 2 Tables (added per 18-point plan)
- `stripboard_scenes` — drag-and-drop ordered scene strips.
- `dood_entries` — Day Out of Days per cast/crew.
- `budgets` — top-sheet line items with estimated vs. actual.
- `tokens` — per-user token wallets and ledger.
- `api_keys` — encrypted vault for AI provider keys (service-role only).
- `script_watermarks` — per-user export watermark records.

---

## Color & Typography System

```
ink-950: #050505   (primary background)
ink-900: #0A0A0B   (cards)
ink-800: #111113   (elevated)
ink-700: #1A1A1D   (borders)
ink-600: #26262B   (secondary surfaces)

gold-50:  #FBF5DC  (highlights)
gold-100: #F4E5A8  (primary text)
gold-200: #EDD37A  (secondary text)
gold-300: #E5C054
gold-400: #D4AF37  (brand)
gold-500: #B8962A
gold-600: #8E7220  (pressed)
gold-700: #665217
```

Fonts: Cormorant Garamond (display) · Inter (body) · Gidugu / Vemana 2000 (Telugu).
Tracking: `tracking-cinema` (0.32em) for hero/brand text.

---

## Component Map

```
src/
├── components/
│   ├── BokehCursor.tsx     # Mouse-tracking gold light
│   ├── Nav.tsx             # Sticky nav with scroll state
│   ├── Hero.tsx            # Parallax hero + lens flare
│   ├── Bento.tsx           # Capabilities grid
│   ├── BeforeAfter.tsx     # Storyboard ↔ 4K slider
│   ├── VaultSection.tsx    # Actress Vault demo
│   ├── Pricing.tsx         # 4-tier pricing
│   ├── CrewMode.tsx        # On-set live tracker
│   ├── CTA.tsx             # Final call-to-action
│   ├── Footer.tsx          # Footer
│   ├── Reveal.tsx          # Scroll reveal wrapper
│   └── admin/
│       └── SuperAdmin.tsx  # /super-admin global command
├── lib/
│   └── supabase.ts         # Supabase singleton
└── App.tsx                 # Route gate (landing vs admin)
```

---

## Security Checklist

- [x] All tables RLS-enabled with ownership checks.
- [x] No `USING (true)` policies.
- [x] API keys never shipped to client (server-side via Edge Functions).
- [x] Payment webhooks signature-verified.
- [ ] Per-user automatic script watermarking on export.
- [ ] Edge Function rate limiting per AI feature.
- [ ] Admin route server-side gated (currently UI gate only).

---

## Development Phases

### Phase 1 (current): Foundation
- Supabase schema, RLS, seeds.
- Cinematic landing page with all 11 sections.
- Super Admin global command.

### Phase 2: Core Features
- Storyboard editor (two-track) with shot metadata.
- Actress Vault upload + --cref injection.
- Universal AI Router Edge Function.

### Phase 3: Production Tools
- Stripboard drag-and-drop + DooD generator.
- Budget top-sheet with estimated vs. actual.
- Digital call sheets w/ WhatsApp/SMS delivery.

### Phase 4: 4K Pre-vis & Crew
- Kling 3.0 integration with director camera controls.
- Live shot tracker + voice commands.
- Mobile (RN Bare CLI) initial build.

### Phase 5: Scale
- App Store / Play Store submission.
- Enterprise team collaboration.
- White-label exports.
