# Graph Report - kochi-bakery-platform  (2026-12-07)

## Corpus Check
- 142 files · ~64,015 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 745 nodes · 2314 edges · 36 communities (29 shown, 7 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 42 edges (avg confidence: 0.91)
- Token cost: 145,532 input · 0 output

## Community Hubs (Navigation)
- Storefront Home Sections
- Menu & Tray Building
- Shop Config & Validation
- Pricing & Order Storage
- Shop Pages & Kitchen Wiring
- Checkout Flow
- Custom Cake Enquiry
- Original Build Brief
- Order Repository Contract
- Stage 1 Release Plan
- Kitchen Order Board
- Kitchen Demo & Offers
- Order Status & UPI
- TypeScript Config
- Product Options & Photos
- Runtime Dependencies
- Engineering Rules
- Enquiry Quoting
- Dev Dependencies
- WhatsApp Messages
- Lint & Build Config
- Package Metadata
- Placeholder Brand Rules
- Root Layout & Fonts
- Product & Order Model Docs
- Owner Proof Metrics
- npm Scripts
- Data Mode & Repositories
- Money in Paise
- react-hook-form (unused?)
- Zustand Store Lib
- Tailwind
- Tailwind PostCSS
- Vite React Plugin
- PostCSS Config

## God Nodes (most connected - your core abstractions)
1. `ShopConfig` - 89 edges
2. `Product` - 64 edges
3. `formatInr()` - 49 edges
4. `react` - 46 edges
5. `lucide-react` - 40 edges
6. `Order` - 39 edges
7. `getOrderRepository()` - 36 edges
8. `KitchenShell()` - 27 edges
9. `MenuClient()` - 27 edges
10. `createDemoOrderRepository()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `recalculateOrderTotals (lib/pricing.ts)` --semantically_similar_to--> `RLS & Server-Side Recompute Rules`  [INFERRED] [semantically similar]
  docs/superpowers/plans/2026-12-04-approach-a-demo.md → Bakery Website Claude Code Prompt.md
- `Executive Summary & Commission-Free Positioning` --semantically_similar_to--> `Positioning: Replace DMs for Planned Orders, Alongside Swiggy/Zomato`  [INFERRED] [semantically similar]
  docs/superpowers/specs/2026-12-04-kochi-bakery-platform-design.md → Bakery Website Claude Code Prompt.md
- `Under-1-Day New Shop Onboarding Checklist (7 steps)` --semantically_similar_to--> `Under-1-Day Shop Onboarding Checklist (PRD)`  [INFERRED] [semantically similar]
  README.md → docs/superpowers/specs/2026-12-04-kochi-bakery-platform-design.md
- `EnquiryFormProps` --references--> `ShopConfig`  [EXTRACTED]
  components/custom/EnquiryForm.tsx → lib/types.ts
- `EnquiryFulfilmentSectionProps` --references--> `ShopConfig`  [EXTRACTED]
  components/custom/EnquiryFulfilmentSection.tsx → lib/types.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Integer Paise Money Pipeline** — agents_money_in_integer_paise, docs_superpowers_plans_2026_12_04_approach_a_demo_format_inr, docs_superpowers_plans_2026_12_04_approach_a_demo_recalculate_order_totals, docs_superpowers_plans_2026_12_04_approach_a_demo_calculate_enquiry_total_paise, docs_superpowers_plans_2026_12_04_approach_a_demo_build_upi_link [INFERRED 0.85]
- **Shop-Slug-Scoped Storage Isolation** — agents_multi_tenant_isolation, docs_superpowers_plans_2026_12_04_approach_a_demo_demo_order_repository, docs_superpowers_plans_2026_12_04_approach_a_demo_use_tray_store, readme_data_mode_toggle [INFERRED 0.85]
- **Enquiry Quote -> Convert -> Pay -> Confirmed Rs Proof Flow** — docs_superpowers_specs_2026_12_04_kochi_bakery_platform_design_enquiry_proof_accounting, docs_superpowers_plans_2026_12_04_approach_a_demo_calculate_enquiry_total_paise, docs_superpowers_plans_2026_12_04_approach_a_demo_compute_proof_metrics, docs_superpowers_plans_2026_12_04_approach_a_demo_build_upi_link, docs_superpowers_plans_2026_12_04_approach_a_demo_kitchen_shell [INFERRED 0.85]

## Communities (36 total, 7 thin omitted)

### Community 0 - "Storefront Home Sections"
Cohesion: 0.05
Nodes (77): HIGHLIGHTS, ShopSiteLayout(), ShopSiteLayoutProps, StorefrontPage(), StorefrontPageProps, KitchenHeader(), KitchenHeaderProps, KitchenShellProps (+69 more)

### Community 1 - "Menu & Tray Building"
Cohesion: 0.07
Nodes (59): firstParam(), MenuPage(), MenuPageProps, PrepListViewProps, BoxBuilderProps, launchFlyToTray(), launchRollToBox(), playLandingBurst() (+51 more)

### Community 2 - "Shop Config & Validation"
Cohesion: 0.08
Nodes (33): inrFormatter, TENANTS, BoxDefinitionSchema, DateYYYYMMDD, DefaultOfferSeedSchema, HexColorSchema, IndianPhoneSchema, IntPaiseSchema (+25 more)

### Community 3 - "Pricing & Order Storage"
Cohesion: 0.11
Nodes (25): generateOrderCode(), randomAlphabetChar(), calculateEnquiryTotalPaise(), recalculateBoxLine(), recalculateOrderTotals(), resolveDeliveryPaise(), createDemoOrderRepository(), readEnquiries() (+17 more)

### Community 4 - "Shop Pages & Kitchen Wiring"
Cohesion: 0.08
Nodes (39): KitchenPage(), KitchenPageProps, generateMetadata(), ShopLayout(), ShopLayoutProps, OrderStatusPage(), OrderStatusPageProps, handleConvert() (+31 more)

### Community 5 - "Checkout Flow"
Cohesion: 0.10
Nodes (31): CheckoutModal(), handlePlaceOrder(), CheckoutModalProps, STEP_TITLES, DeliveryFields(), DeliveryFieldsProps, OrderLinesReceipt(), OrderLinesReceiptProps (+23 more)

### Community 6 - "Custom Cake Enquiry"
Cohesion: 0.11
Nodes (24): CustomCakePage(), CustomCakePageProps, firstParam(), EnquiryForm(), EnquiryFormProps, OCCASIONS, EnquiryContactValues, EnquiryFulfilmentSection() (+16 more)

### Community 7 - "Original Build Brief"
Cohesion: 0.11
Nodes (25): BoxBuilder, Box-Fold Page Transition, Box Rules Config, Build Brief: Pre-Order Website Platform for Bakeries (Kochi Edition), Build Phases 1-10, cookie-studio Example Tenant, crumb and dough Reference Site (SiteKeep, Melbourne), /custom Enquiry Form (+17 more)

### Community 8 - "Order Repository Contract"
Cohesion: 0.12
Nodes (6): OrderFeedbackCardProps, OrderRepository, DefaultOfferSeed, OrderFeedback, ShopOffer, ShopSettings

### Community 9 - "Stage 1 Release Plan"
Cohesion: 0.23
Nodes (19): CHANGELOG (Stage 1 Demo), Stage 1 Demo Release 2026-12-04 (Tasks 1-9), buildUpiLink (lib/upi.ts), calculateEnquiryTotalPaise (lib/pricing.ts), CheckoutModal & /order/[code] UPI Page (Task 7), computeProofMetrics (lib/proof.ts), createDemoOrderRepository (localStorage + BroadcastChannel), generateOrderCode (lib/order-code.ts) (+11 more)

### Community 10 - "Kitchen Order Board"
Cohesion: 0.24
Nodes (14): DayFilter, FILTER_PILLS, KitchenBoardView(), KitchenBoardViewProps, OrderCard(), OrderCardProps, STATUS_LABEL, customerWhatsAppUrl() (+6 more)

### Community 11 - "Kitchen Demo & Offers"
Cohesion: 0.16
Nodes (14): buildDemoEnquiryInput(), buildDemoOrderInput(), buildSampleLine(), BADGE_OPTIONS, OffersManagerView(), OffersManagerViewProps, QUICK_PRESETS, TARGET_DESTINATIONS (+6 more)

### Community 12 - "Order Status & UPI"
Cohesion: 0.13
Nodes (15): OrderStatusClientProps, PAYMENT_LABELS, PROGRESS_STEPS, UPI_ELIGIBLE_STATUSES, OrderUpiPanel(), OrderUpiPanelProps, BoxSizeOption, DealRow (+7 more)

### Community 13 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 14 - "Product Options & Photos"
Cohesion: 0.20
Nodes (14): PhotoUpload(), handleFiles(), PhotoUploadProps, OptionGroupField(), OptionGroupFieldProps, buildInitialChoices(), ProductSheet(), handleSubmit() (+6 more)

### Community 15 - "Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, @hookform/resolvers@^7.0.10, lenis@^1.3.30, lucide-react@^1.87.0, next@^15.5.29, qrcode@^1.5.4 (+10 more)

### Community 16 - "Engineering Rules"
Cohesion: 0.15
Nodes (13): docs/superpowers Spec & Plan Workflow, AGENTS.md {PLATFORM} Engineering Guidelines, RLS & Server-Side Recompute Rules, Supabase/Postgres Data Model, Theme Tokens & Presets (Candy / Heritage / Fresh), calculateEarliestDates (lib/lead-time.ts), 21st.dev MCP UI Inspiration, Shared Data Model (orders with payment_status, confirmed status) (+5 more)

### Community 17 - "Enquiry Quoting"
Cohesion: 0.23
Nodes (11): EnquiryCard(), EnquiryCardProps, STATUS_BADGE, EnquiryConvertPanel(), EnquiryConvertPanelProps, QuoteForm(), handleSubmit(), QuoteFormProps (+3 more)

### Community 18 - "Dev Dependencies"
Cohesion: 0.13
Nodes (15): devDependencies, eslint-config-next@^15.5.29, jsdom@^31.0.1, @testing-library/react@^16.3.3, @types/node@^24.0.0, @types/qrcode@^1.5.6, @types/react-dom@^19.2.0, typescript@^5.9.3 (+7 more)

### Community 19 - "WhatsApp Messages"
Cohesion: 0.32
Nodes (11): EnquirySuccessCard(), EnquirySuccessCardProps, formatInr(), buildWaUrl(), buildWhatsAppEnquiryUrl(), buildWhatsAppOrderUrl(), buildWhatsAppQuoteUrl(), formatFulfilmentMethod() (+3 more)

### Community 20 - "Lint & Build Config"
Cohesion: 0.18
Nodes (7): compat, __dirname, eslintConfig, __filename, nextConfig, rootDir, rootDir

### Community 21 - "Package Metadata"
Cohesion: 0.18
Nodes (10): eslint@^9.39.5, @testing-library/user-event@^14.6.14, @types/react@^19.2.0, name, private, type, version, eslint (+2 more)

### Community 22 - "Placeholder Brand Rules"
Cohesion: 0.29
Nodes (5): eroor-demo Tenant (Eroor Crumb & Whisk, prefix ED), Pilot Target: Eroor Destination Café-Bakery (Shop #1), Demo URLs (/s/eroor-demo routes), Placeholder Fields Required Before Going Live, README: {PLATFORM} Multi-Tenant Bakery Pre-Order Platform

### Community 23 - "Root Layout & Fonts"
Cohesion: 0.25
Nodes (5): bricolage, fraunces, gluten, metadata, outfit

### Community 24 - "Product & Order Model Docs"
Cohesion: 0.29
Nodes (6): Four Order Styles (box / options / simple / enquiry), OptionGroup Type, Product Type Model, Signature Carousel with Shape-Aware Motion, 60-Day Proof Report, Stage 3: Proof & Motion Polish

### Community 25 - "Owner Proof Metrics"
Cohesion: 0.38
Nodes (5): ProofKpiStrip(), ProofKpiStripProps, computeProofMetrics(), CONFIRMED_STATUSES, ProofMetrics

### Community 26 - "npm Scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 27 - "Data Mode & Repositories"
Cohesion: 0.47
Nodes (5): Demo Mode vs Live Mode (NEXT_PUBLIC_DATA_MODE), OrderRepository Interface, ShopRepository Interface, ShopRepository & OrderRepository Contracts (lib/repo), NEXT_PUBLIC_DATA_MODE Toggle (demo / live throws Stage 2 error)

### Community 28 - "Money in Paise"
Cohesion: 0.40
Nodes (4): formatInr(paise) (lib/format.ts), ShopConfigSchema & ProductSchema (lib/schemas.ts), Under-1-Day Shop Onboarding Checklist (PRD), Under-1-Day New Shop Onboarding Checklist (7 steps)

## Knowledge Gaps
- **8 isolated node(s):** `Tech Stack (Next.js 15, Tailwind v4, GSAP, Lenis, Zustand, Supabase, Vercel)`, `Box Rules Config`, `OptionGroup Type`, `Pinned Horizontal How-It-Works Section`, `UPI Deep Link Payment (upi://pay)` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 154 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ShopConfig` connect `Storefront Home Sections` to `Menu & Tray Building`, `Shop Config & Validation`, `Pricing & Order Storage`, `Shop Pages & Kitchen Wiring`, `Checkout Flow`, `Custom Cake Enquiry`, `Order Repository Contract`, `Kitchen Order Board`, `Kitchen Demo & Offers`, `Order Status & UPI`, `Enquiry Quoting`, `WhatsApp Messages`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **What connects `Tech Stack (Next.js 15, Tailwind v4, GSAP, Lenis, Zustand, Supabase, Vercel)`, `Box Rules Config`, `OptionGroup Type` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Storefront Home Sections` be split into smaller, more focused modules?**
  _Cohesion score 0.05430968726163234 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Storefront Home Sections` to `Menu & Tray Building`, `Shop Config & Validation`, `Shop Pages & Kitchen Wiring`, `Checkout Flow`, `Custom Cake Enquiry`, `Kitchen Order Board`, `Kitchen Demo & Offers`, `Order Status & UPI`, `Product Options & Photos`, `Runtime Dependencies`, `Enquiry Quoting`, `Package Metadata`, `Owner Proof Metrics`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `Menu & Tray Building` be split into smaller, more focused modules?**
  _Cohesion score 0.06925418569254185 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Storefront Home Sections` to `Menu & Tray Building`, `Shop Pages & Kitchen Wiring`, `Checkout Flow`, `Custom Cake Enquiry`, `Kitchen Order Board`, `Order Status & UPI`, `Runtime Dependencies`, `Enquiry Quoting`, `WhatsApp Messages`, `Lint & Build Config`, `Package Metadata`, `Root Layout & Fonts`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `Shop Config & Validation` be split into smaller, more focused modules?**
  _Cohesion score 0.08080808080808081 - nodes in this community are weakly interconnected._