# zArma Studio — Cloud Edition

Original project by [@Varne666](https://github.com/Varne666/zArma-Studio), ported to run on Vercel with cloud LLM APIs.

## What changed

| Original | This version |
|---|---|
| Ollama (local LLM) | Claude / GPT-4o / Gemini / Grok via API |
| DiffBIR (local GPU) | Real-ESRGAN + GFPGAN + SwinIR via Replicate |
| LaMa (local GPU) | LaMa via Replicate |
| Node/Python local server | Next.js 14 API routes (Vercel serverless) |
| Desktop only | Works on mobile browser |

All features preserved: Image Analysis, Z-Image Turbo, Nano Banana Pro 3, ARMscaler, WM Remover, prompt history/favorites/export, JSON/prose toggle, NSFW mode, custom JSON examples.

---

## Setup & Deploy

### 1. Clone / upload to GitHub

```bash
git init
git add .
git commit -m "initial"
git remote add origin https://github.com/YOUR_USERNAME/zarma-studio.git
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → New Project → import your GitHub repo
2. Framework: **Next.js** (auto-detected)
3. No environment variables needed at deploy time — all keys are entered in-app

Click Deploy. Done.

### 3. Add your API keys in-app

Open the app → click **⚙ SETTINGS** → paste your keys:

| Provider | Get key from |
|---|---|
| Claude | [console.anthropic.com](https://console.anthropic.com) |
| GPT-4o | [platform.openai.com](https://platform.openai.com) |
| Gemini | [aistudio.google.com](https://aistudio.google.com) |
| Grok | [console.x.ai](https://console.x.ai) |
| Replicate | [replicate.com/account](https://replicate.com/account/api-tokens) |

**Keys are stored in your browser's localStorage only — never sent to any server except the provider's own API.**

---

## Local development

```bash
npm install
npm run dev
# Open http://localhost:3000
```

---

## Replicate models used

| Feature | Model |
|---|---|
| Super Resolution | Real-ESRGAN (nightmareai) |
| Face Restoration | GFPGAN v1.4 (tencentarc) |
| Denoise | SwinIR (cjwbw) |
| Watermark Removal | LaMa inpainting (andreasjansson) |

Replicate charges per prediction — typically $0.001–0.01/image depending on model.

---

## Credits

Original: [Varne666/zArma-Studio](https://github.com/Varne666/zArma-Studio) — MIT License
