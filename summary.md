# ProSolve (Codeforces Wrapped) — Project Summary

This document summarizes everything built and updated in **ProSolve** so far.

---

## Timeline of Updates

### 1. Repository Audit & Foundation
- Audited the existing `codeforces-wrapped/` client-side application (Story carousel, Bento dashboard, 1v1 Duel, "Try These Next" recommendations, 1080×1350 PNG poster export, and 31-tag Topic Roadmap).
- Updated `overview.md` with a complete directory map, file-by-file breakdown, current progress, and future goals aligned with `idea.md`.

### 2. Update-1 — Engaging Opening, Animations & Middle Workspace
- **Split-Hero Opening** (`codeforces-wrapped/index.html`, `css/hero.css`, `js/hero.js`):
  - Built a minimalist dark split-hero inspired by `img.jpeg` featuring *"Codeforces in Motion"*, a clear explanation of what ProSolve does, and **Get Started** / **Try Demo** CTAs.
  - Added a 3-card **What We Do** strip (`01 / WRAPPED`, `02 / PRACTICE & DUEL`, `03 / ROADMAP`).
- **Animations**:
  - Opening curtain lift reveal with staggered headline/CTA entrance.
  - Interactive rotating **3D ASCII Dot-Matrix Sphere** (`#asciiSphere`) with mouse-tilt parallax.
  - `IntersectionObserver` scroll-triggered reveals (with `prefers-reduced-motion` support).
- **Middle Workspace**: Moved the **Wrapped / Roadmap** mode switcher, search panel, and results into `#workspaceSection` in the middle portion of the page.

### 3. Update-2 — Dedicated Practice Sheet Page
- Built `codeforces-wrapped/sheet.html`, `css/sheet.css`, and `js/sheet.js` and wired the hero **Get Started** button directly to `sheet.html`.
- Organized curated Codeforces problems from `questions.txt` into topic-wise sections with ascending ratings, tag links, and filters.

### 4. Update-3 — Local Problem Database & Personalized Practice Engine
- Replaced the static classic sheet with **`codeforces-wrapped/js/problem_db.js`** (`PROBLEM_DB`), containing **167 curated logic- & patience-building problems** across the 5 Roadmap sections (32–38 problems per section):
  - *Foundations* (38)
  - *Core Techniques* (32)
  - *Data Structures & DP* (32)
  - *Graphs & Trees* (32)
  - *Strings, Math & Specialized* (33)
- Upgraded **`codeforces-wrapped/js/sheet.js`** into a personalized analysis engine:
  - Fetches `user.info` and `user.status` from the Codeforces API for the entered handle.
  - **Recovery & Weak Topics**: Surfaces actual unsolved CF attempts plus curated weak-topic picks in `currRating ± 200`.
  - **Stretch & Patience (Solved Topics)**: Picks challenging curated problems in solved topics within `currRating ± 200`.
  - **Explore Untouched Topics**: Picks problems in untouched topics within `currRating ± 100` plus foundational warmups below `currRating - 100`.
  - Includes a **Curated DB (5 Sections)** browser tab.

### 5. Update-4 — Auto-Synced Sheet & Study/Focus Theme
- Removed manual question-marking in the personalized practice sheet; problem status is now driven strictly by Codeforces AC history with a live **45-second auto-refresh** (`Auto-sync in 45s` + `Sync now` button).
- Updated the background (`#0b0f17`) and button/accent palette (`#34d399` sage-emerald + `#60a5fa` soft blue) for a calm, distraction-free **study & focus** vibe.

### 6. Update-5 — Screenshot-Inspired Hero UI, Three.js, Direct Story Wrapped & Rank Glow
- **Redesigned Opening UI/UX** (`index.html`, `hero.css`, `hero.js`): Added a minimalist top nav, condensed display typography (*"SOLVE WITH PRECISION"*), a tilted 3D showcase card housing the glowing ASCII sphere, a right-edge vertical scroll rail, and a **Three.js** 3D stardust particle canvas.
- **Wrapped-Only Middle Section (Direct Story Mode)**: Removed the Roadmap switcher and Story/Dashboard toggle so Wrapped launches directly in Story Mode with smooth animations.
- **Deterministic Recommendations & Rank Glow**: Replaced random recommendation shuffling with deterministic `Next 4` pagination (`recommendations.js`) and upgraded `RANK_THEMES` + `--accent-glow` (`config.js`, `utils.js`, `cards.css`) so every rank—including luminous silver-cyan for `newbie`—has a bright, engaging glow.

### 7. Update-6 — Streamlined Full-Career Wrapped & Informative Cards
- Removed the period selector (`30 / 60 / 90 days / Full career`) from the UI so typing a handle immediately shows the user's **Full Career** Wrapped (`rangeDays = 0`).
- Removed **Contest Momentum**, **Peak Focus Clock**, **Pending Upsolves**, and **Problems For You** cards.
- Added **Growth Trajectory** (early vs. recent solved rating & contest peak), **Topic Mastery Coverage** (`X / 31` Codeforces tags), and **Language Footprint** (submission language breakdown).

### 8. Update-7 — Onboarding Flow, Dashboard Hub, Zero-Lag Caching & Forest/Cream Palette
- **Warm Forest & Cream Palette** (`css/base.css`, `css/hero.css`): Updated theme tokens to deep forest green (`#102119`), warm cream (`#f3e8d2`), and cork-gold (`#d99b52`) inspired by the `oryzo.ai` reference.
- **Sign-In & Onboarding** (`onboarding.html`, `css/onboarding.css`, `js/onboarding.js`): **GET STARTED** now routes to `onboarding.html`, verifying the Codeforces handle, auto-redirecting returning users to `dashboard.html`, and guiding new users through track selection (**ICPC** / **DSA** / **Upskill**), Dream Rating or Dream Company & Role, and discovery source (*YouTube, Scaler, etc.*).
- **Dashboard Hub** (`dashboard.html`, `css/dashboard.css`, `js/dashboard.js`): Features 4 redirections (**Profile**, **Contest**, **Community**, **Settings**), a **16-Week Problem-Solved Heatmap**, and a track-tailored **Daily Mission**.
- **Eliminated Sync Lag** (`js/sheet.js`, `js/dashboard.js`): Removed the continuous 45s polling timer and switched to `localStorage` caching (`prosolve_user_cache_v1`) with manual **Refresh CF**.

### 9. Update-8 — Upgraded Profile, Pure Black Landing, White Sphere, CP Ticker & Conway's Game of Life
- **Detailed Profile View** (`dashboard.js`, `dashboard.css`): Displays **Daily Streak** (current & best), **Current Rating / Peak**, **Algorithmic Problems Solved**, **Strongest Topic**, Goal/Milestone progress bar, Difficulty Spread, Topic Mastery bars, and editable **GitHub, LinkedIn, and Email** links.
- **Distinct Dashboard Palette** (`dashboard.css`): Styled `dashboard.html` with a dedicated Obsidian (`#090b10`) + Electric Cyan/Indigo (`#38bdf8`, `#818cf8`) + Mint (`#34d399`) theme.
- **Pure Black Landing, White Sphere & CS Animations** (`index.html`, `hero.css`, `hero.js`): Switched the landing page to Pure Black (`#030305`) with a luminous **white-spotted 3D sphere**, an animated **Competitive Programming algorithm & verdict ticker**, and an interactive **Conway's Game of Life** simulation (with Gosper Glider Gun, Randomize, Play/Pause, and click-to-seed).
