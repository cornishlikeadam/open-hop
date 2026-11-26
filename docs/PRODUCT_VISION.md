# Open Hop by Robotic Discipline — Product Vision, Interview Findings & Open-Source Architecture

> Captured via structured product-discovery interview (96% confidence locked).
> This document is the single source of truth for what Open Hop **actually** is, how it looks and feels, what ships 100% real on Day 1 (zero fake UI), and the exact free-first open-source infrastructure stack.

---

## 1. The Real 60-Second Scene (Why Open Hop Exists)

Open Hop is an **informal serial-entrepreneur hangout desk** — a shared playful sandbox + productivity/dev workstation where friends (or randomly matched strangers) and AI bots browse, riff, play, learn, research, and ship real work together.

**What happens in the first 60 seconds:**
1. Open the visual mind-map pad and pull up everyday live tabs side-by-side:
   - Scrolling social/visual feeds (X / Instagram / moodboards) for inspiration
   - Watching a YouTube video while researching
   - Working on an assignment, document, business plan, or real terminal
   - Checking a DoorDash order or everyday web errand
2. Ask a **screen-aware AI** directly *inside* any tab — it can see that tab's live content (video context, DOM/extract, files, terminal output) and answer or act right there.
3. Pull in friends (or hop into **Stranger Mode**) for an **interactive FaceTime-like shared map**: live avatars + spatial voice (free) and live circular video bubbles (Pro), seeing and building on the same visual world together.

---

## 2. Visual Identity (Locked)

- **Default Mode — Direction A (Warm Sculpted Clay × 90s Toy Hardware):**
  - Sunlit ceramic-clay dot-grid pad (`#F5EFE2`) belonging unmistakably to the **Lamp Bunny Mini** universe.
  - Soft sculptural matte clay cards with subtle molded-plastic bevels, crisp dark charcoal outlines, and joyful 90s arcade primary pops (**Cherry**, **Electric Cobalt**, **Marigold**, **Phosphor Mint**).
  - Prominent, always-accessible **Search & Spawn Omnibar** on the pad.
- **Dark Mode — Direction B (Dark 90s Arcade CRT — No Brown/Amber Bezels):**
  - Deep obsidian arcade grid canvas with glowing phosphor terminal & subtle CRT energy.
  - **Explicit rule:** No muddy brown or amber bezels. Replace brown/amber frames with sleek charcoal-clay bezels accented by complementary multicolor / iridescent 90s arcade gradients (cobalt, mint, cherry, electric violet) and crisp contrast.

---

## 3. Core Product Rules & Zero-Fake-UI Discipline

1. **Zero fake UI:** No mocked LLM responses, no fake terminal stdout, no dead `@handle` links, no filler descriptions. If a real capability hits a paid infrastructure limit, flag it explicitly and explore open-source alternatives first.
2. **Only permitted preview:** The **Offline "Last Book" Knowledge Pack** ("our own downloadable offline internet") may be clearly badged as an upcoming preview module in Hop Lab until its dataset pipeline is built.
3. **Multiplayer & Stranger Mode:**
   - **Free Tier:** Real user accounts, rich onboarding, **clickable `@handle` profiles**, live cursors, working realtime **Ping & Pulse**, live **avatars + spatial WebRTC voice**, and **Stranger Mode** (random matchmaking where each person brings up to **3 boards/cards** — **6 visible together** — with **Skip**, **Keep Hanging**, and **Add to Group**).
   - **Pro Tier (Gated cleanly for now):** Live circular **WebRTC FaceTime Video Bubbles** floating directly on the mind-map.

---

## 4. Phased Rollout Order

### Given Baseline
- Everyday live tabs arranged on the visual mind-map pad (YouTube, inspiration feeds, assignments/docs, everyday web/errands) + prominent search/spawn bar.

### Phase 1 — Ship 100% Real First
1. **Clay × 90s Arcade UI Redesign** (Direction A light default + non-brown multicolor Direction B dark mode + search bar).
2. **Real Auth, Onboarding & Clickable `@handle` Profiles** (Supabase Postgres + Auth + Profiles).
3. **Screen-Aware AI Inside Every Tab** (real LLM via free-tier Groq / Gemini / OpenRouter + BYOK / Ollama).
4. **Real Interactive Terminals & Live Tabs** (`xterm.js` + WebContainers in-browser terminal; real YouTube & live web tabs; open-source Playwright/Docker/E2B bridge for sites that block iframes).
5. **Real Multiplayer + Free Voice + Stranger Mode (3+3 boards) + Pro Video Gate** (Supabase Realtime Broadcast/Presence + open-source WebRTC audio signaling + working Ping & Pulse).

### Phase 2 — Cleanly Staged Rollout
1. **Mobile-native spatial pad experience** (touch pan/zoom, card deck switcher).
2. **Offline "Last Book" Knowledge Pack** (downloadable offline knowledge base + local search).
3. **Relatable Security Dashboard** (clear permissions, active sessions, fail-closed agent gates).
4. **Lamp Bunny Mini Hardware Bridge & Troubleshooting Portals** (visual mind-map diagnostic portals for fixing real-world hardware: cars, TVs, radios, electronics — shallow layers, no deep menu mazes).

---

## 5. Free-First Open-Source Infrastructure Stack

| Layer | Open-Source / Free-First Tool | Free Tier / Cost | What It Powers |
|---|---|---|---|
| **Database, Auth, Profiles & Realtime** | **Supabase** (open-source Postgres + GoTrue + Realtime) | Free tier: 500MB DB, 50k MAU, 200 concurrent realtime | Real users, onboarding, clickable `@handle` profiles, persistent pads, live cursors, working Ping & Pulse, Stranger Mode matchmaking |
| **Real LLM (Screen-Aware AI)** | **Groq** (Llama 3.3 / Qwen / Vision) + **Google AI Studio (Gemini Flash)** + **OpenRouter** free models + **Ollama** (local) | Free API tiers + user BYOK | Real screen-aware AI chat & actions inside every tab |
| **Real In-Browser Terminal** | **xterm.js** (MIT) + **StackBlitz WebContainers** | Free (runs in browser WASM, $0 server cost) | Real interactive shell, Node.js, file editing & dev workflow right inside any pad card |
| **Voice (Free) & FaceTime Video (Pro)** | Native **WebRTC** (`RTCPeerConnection`) + Supabase Realtime signaling + public STUN | $0 P2P (add open-source **Coturn** TURN server on VPS only if strict NATs need relay) | Free live avatar voice rooms + Stranger Mode voice; Pro circular video bubbles |
| **Full Chrome Tabs (X, IG, DoorDash) & Native Linux** | Open-source **Docker (Playwright/Chromium + Selkies/noVNC + ttyd)** on a VPS, OR **E2B** (open-source Firecracker microVMs) | Oracle Cloud Always Free ARM VPS ($0) or E2B free hobby credits ($100 starter) | Full remote browser tabs that bypass `X-Frame-Options` + full Linux containers |

---

## 6. Self-Hosted VPS / Docker & E2B Setup Guide (For Full Chrome + Full Linux VMs)

### Option A — Free / Cheap Self-Hosted Docker VM Host (100% Open Source)
1. **Get a Linux VPS:**
   - **Free option:** Oracle Cloud **Always Free** Ampere ARM VM (up to 4 OCPUs / 24GB RAM — enough for multiple live Chromium + terminal containers).
   - **Paid budget option ($4–$6/mo):** Hetzner Cloud, DigitalOcean, or Fly.io.
2. **Install Docker & Caddy (automatic HTTPS):**
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
3. **Run an open-source Browser + Terminal container** (e.g., `lscr.io/linuxserver/chromium:latest` with KasmVNC/Selkies WebRTC stream + `tsl0922/ttyd` for WebSocket terminal):
   ```bash
   docker run -d --name openhop-vm01 \
     -p 3001:3000 \
     -e PUID=1000 -e PGID=1000 \
     -e CUSTOM_USER=openhop -e PASSWORD=<strong-pass> \
     --shm-size="1gb" \
     lscr.io/linuxserver/chromium:latest
   ```
4. **Expose over HTTPS** via Caddy or Cloudflare Tunnel (`cloudflared`, free) and set `OPEN_HOP_VM_SUPERVISOR_URL` + `OPEN_HOP_VM_SUPERVISOR_TOKEN` in Open Hop's Vercel environment variables.

### Option B — E2B Open-Source Sandbox Key (Fastest Zero-Ops Cloud VMs)
1. Sign up at [e2b.dev](https://e2b.dev) (open-source Apache-2.0 Firecracker sandbox runtime; includes free starter credits).
2. Grab your `E2B_API_KEY` from the E2B dashboard.
3. Add `E2B_API_KEY` to `.env.local` (local dev) and Vercel Project Settings → Environment Variables.
4. Open Hop's computer supervisor routes `exec`, `files`, and desktop/browser sandboxes directly to real isolated E2B microVMs.
