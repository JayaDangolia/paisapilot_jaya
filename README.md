# PaisaPilot — Make every rupee work.

**Plan. Compare. Pay. Save. Grow.**

PaisaPilot is a mobile-first consumer fintech and intelligent commerce web application built for Indian consumers. It unifies monthly financial planning, daily pocket-money management, cross-platform price comparison, monthly essentials optimisation, card offer ranking, budget-aware Scan & Pay, and long-term wealth simulation.

---

## Core Demonstration Journeys

### Journey A — Online Purchase Optimisation
Home → Monthly Essentials → Compare 4 strategies (`₹5,000` usual → `₹4,350` items) → Apply HDFC `₹150` instant offer → `₹4,200` unified checkout → `₹800` remaining grocery budget → Allocate surplus to a savings goal (without double-counting) → Explore hypothetical long-term compounding on Wealth.

### Journey B — Offline Budget-Aware Scan & Pay
Home → Center **Scan & Pay** tab (`/scan`) → Decode live camera QR (`jsqr`), upload QR image, enter UPI ID manually, or tap **Try Demo QR** (`Sharma General Store • sharmastore@upi • ₹450`) → Inspect category budget impact (`₹5,000 − ₹450 = ₹4,550 left`, *"Within your monthly budget."*, updated daily allowance) → Confirm demo payment (`Confirm demo payment`) → View updated budget & Transaction History (ordinary spending records `₹0` savings).

Both journeys share one `localStorage` state (`paisapilot_app_state_v3`) and reconcile across Home, Budget, Transactions, Wealth, and Financial Copilot.

---

## Smartphone Presentation & Routes

- **Desktop Presentation (`≥ 1024px`)**: Renders the live mobile app inside an iPhone Pro-inspired titanium smartphone frame (`~393 × 852` logical viewport, Dynamic Island, status bar, hidden scrollbars) paired with a side showcase panel featuring **Mobile View / Desktop View** toggle, **Explore Product Case Study**, and **Install App**.
- **Actual Mobile Devices (`< 1024px`)**: Full-bleed native mobile viewport (`100dvh`, safe-area insets) with zero decorative bezel or desktop controls.
- **Primary Bottom Navigation**: `Home | Compare | [Scan & Pay] | Budget | Wealth` (Profile moved to top-right avatar).
- **Secondary Routes**: `/essentials`, `/product/:id`, `/offers`, `/checkout`, `/order-success`, `/scan/preview`, `/scan/success`, `/transactions`, `/notifications`, `/insights`, `/roadmap`, `/case-study`, `/showcase`.

---

## Local Product Photography

Permitted product packshots from Open Food Facts, Open Beauty Facts, Open Products Facts, and Wikimedia Commons are stored locally in `public/images/products/` and displayed on white surfaces with `object-fit: contain`. Products without a verified local packshot use an understated neutral placeholder. Real photography does not imply live merchant prices.

---

## Implemented vs Simulated Functionality & Known Limitations

- **Functional in Prototype**: Budget & safe-to-spend calculations (including upcoming essentials reservation), 4-strategy basket optimiser, 35-product same-pack comparison, deterministic payment offer engine, live camera & gallery QR decoding (`jsqr`) with untrusted URI validation, idempotent checkout & QR confirmation, order cancellation/reversal, non-double-counted goal sweeps, reconciled multi-month history, SIP calculator (including 0% return), rules-based Copilot, PWA manifest & service worker.
- **Simulated**: Sample merchant prices, stock availability, card offer rules, stock research metrics, and simulated online/UPI payment confirmations. No NPCI, bank, Account Aggregator, or live merchant APIs are connected.
- **Case Study PDF**: `/case-study` and `/showcase` link to `public/PaisaPilot-Case-Study.pdf` (supplied separately).

---

## Local Development & Vercel Deployment

```bash
npm install
npm run dev
npm run build
```

Deploy directly to **Vercel** (auto-detects Vite, build `npm run build`, output `dist/`):
- [vercel.json](file:///c:/Users/Jaya%20Dangolia/OneDrive/Desktop/paisapilot/vercel.json) handles SPA route rewrites to `/index.html`.
- All routes work directly without login; HTTPS on Vercel enables `navigator.mediaDevices.getUserMedia` camera QR scanning on mobile browsers.
