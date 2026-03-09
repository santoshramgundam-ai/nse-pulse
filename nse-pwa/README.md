# NSE Pulse PWA — Deployment Guide

## What's in this folder
```
nse-pwa/
├── public/
│   ├── index.html       ← Main HTML (PWA meta tags included)
│   ├── manifest.json    ← PWA manifest
│   ├── sw.js            ← Service Worker (offline support)
│   └── icons/           ← App icons for iPhone home screen
├── src/
│   ├── main.jsx         ← React entry point
│   └── App.jsx          ← Full app code
├── package.json
├── vite.config.js
└── README.md            ← This file
```

---

## Step 1 — Install Node.js (if not installed)
Download from https://nodejs.org (LTS version)

---

## Step 2 — Build the app on your computer

Open Terminal and run:
```bash
cd nse-pwa
npm install
npm run build
```
This creates a `dist/` folder with the production app.

---

## Step 3 — Deploy FREE to Vercel (easiest)

**Option A: Drag & Drop (no account needed almost)**
1. Go to https://vercel.com
2. Sign up free (use GitHub/Google)
3. Click "Add New → Project"
4. Drag the entire `nse-pwa` folder onto the page
5. Vercel auto-detects Vite → click **Deploy**
6. You get a URL like: `https://nse-pulse-xyz.vercel.app`

**Option B: Vercel CLI**
```bash
npm install -g vercel
vercel --prod
```

---

## Step 4 — Add to iPhone Home Screen

1. Open Safari on your iPhone
2. Go to your Vercel URL (e.g. `https://nse-pulse-xyz.vercel.app`)
3. Tap the **Share button** (box with arrow pointing up) at the bottom
4. Scroll down and tap **"Add to Home Screen"**
5. Name it **"NSE Pulse"** → tap **Add**

✅ The app now appears on your home screen like a native app!
It works offline, has no browser chrome, and feels 100% native.

---

## Alternative: Netlify

1. Go to https://netlify.com → Sign up free
2. Run `npm run build` locally
3. Drag the `dist/` folder to https://app.netlify.com/drop
4. Get your URL instantly

---

## Notes
- Data is currently **simulated** (realistic mock data)
- To get **live NSE data**, you'd need to connect a financial data API
  (Upstox, Zerodha Kite, Alpha Vantage, or NSE's own data feed)
- The AI Insight button calls the Anthropic Claude API
  — make sure the app is served via HTTPS for this to work
