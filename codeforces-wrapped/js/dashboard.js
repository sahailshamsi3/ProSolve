/* ===== Dashboard: Auto-Login, Problem-Solved Heatmap, Daily Mission & 4 Views ===== */
const PROFILE_KEY = "prosolve_profile_v1";
const USERS_DB_KEY = "prosolve_users_db_v1";
const CACHE_KEY = "prosolve_user_cache_v1";
const COMMUNITY_KEY = "prosolve_community_posts_v1";

let profile = null;
let cfCache = null;
let activeTab = "overview";

function esc(s) {
    return String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m]));
}

function problemUrl(id) {
    const m = String(id).match(/^(\d+)([A-Z]\d*)$/i);
    return m ? `https://codeforces.com/problemset/problem/${m[1]}/${m[2].toUpperCase()}` : "https://codeforces.com/problemset";
}

function loadSession() {
    try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (!raw) return null;
        const p = JSON.parse(raw);
        return p && p.handle ? p : null;
    } catch (e) {
        return null;
    }
}

function loadCache(handle) {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const c = JSON.parse(raw);
        if (c && c.handle && c.handle.toLowerCase() === handle.toLowerCase()) return c;
    } catch (e) { }
    return null;
}

async function refreshDashboardCF(silent = false) {
    if (!profile) return;
    const btn = document.getElementById("dashRefreshBtn");
    const statusEl = document.getElementById("dashSyncStatus");
    if (!silent) {
        btn.disabled = true;
        btn.textContent = "Syncing...";
        statusEl.textContent = "Fetching CF...";
    }
    try {
        const [infoRes, subsRes, ratingRes] = await Promise.all([
            fetch("https://codeforces.com/api/user.info?handles=" + encodeURIComponent(profile.handle)).then(r => r.json()),
            fetch("https://codeforces.com/api/user.status?handle=" + encodeURIComponent(profile.handle)).then(r => r.json()),
            fetch("https://codeforces.com/api/user.rating?handle=" + encodeURIComponent(profile.handle)).then(r => r.json())
        ]);
        if (infoRes.status !== "OK") throw new Error(infoRes.comment || "CF error");
        cfCache = {
            handle: infoRes.result[0].handle,
            info: infoRes.result[0],
            subs: subsRes.status === "OK" ? subsRes.result : [],
            ratings: ratingRes.status === "OK" ? ratingRes.result : [],
            fetchedAt: Date.now()
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cfCache));
        renderTopbar();
        renderTab();
    } catch (err) {
        statusEl.textContent = "Sync failed: " + err.message;
    } finally {
        btn.disabled = false;
        btn.textContent = "Refresh CF";
    }
}

function renderTopbar() {
    const info = (cfCache && cfCache.info) || {};
    document.getElementById("dashHandle").textContent = profile.handle;
    document.getElementById("dashTrackBadge").textContent = profile.track || "Upskill";
    document.getElementById("openSheetLink").href = "sheet.html?handle=" + encodeURIComponent(profile.handle);
    if (info.titlePhoto || info.avatar) {
        document.getElementById("dashAvatar").src = info.titlePhoto || info.avatar;
    }
    document.getElementById("dashRank").textContent = info.rank
        ? `${info.rank} · ${info.rating || "Unrated"}`
        : "Codeforces Member";
    if (cfCache && cfCache.fetchedAt) {
        const mins = Math.max(0, Math.round((Date.now() - cfCache.fetchedAt) / 60000));
        document.getElementById("dashSyncStatus").textContent = mins === 0 ? "Synced just now" : `Synced ${mins}m ago`;
    }
}

function analyzeUser() {
    const subs = (cfCache && cfCache.subs) || [];
    const info = (cfCache && cfCache.info) || {};
    const currRating = info.rating || 1000;
    const solvedIds = new Set();
    const solvedByDay = {};
    const tagCounts = {};
    const tagTried = {};
    const attemptedTags = new Set();
    const diffBuckets = { "800–1100": 0, "1200–1500": 0, "1600–1900": 0, "2000+": 0 };
    const seenProblems = new Set();

    for (const s of subs) {
        if (!s.problem || !s.problem.contestId || !s.problem.index) continue;
        const pid = `${s.problem.contestId}${String(s.problem.index).toUpperCase()}`;
        if (!seenProblems.has(pid)) {
            seenProblems.add(pid);
            for (const t of (s.problem.tags || [])) {
                attemptedTags.add(t);
                tagTried[t] = (tagTried[t] || 0) + 1;
            }
        }
        if (s.verdict === "OK") {
            if (!solvedIds.has(pid)) {
                solvedIds.add(pid);
                const d = new Date(s.creationTimeSeconds * 1000);
                const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
                solvedByDay[key] = (solvedByDay[key] || 0) + 1;
                for (const t of (s.problem.tags || [])) {
                    tagCounts[t] = (tagCounts[t] || 0) + 1;
                }
                const r = s.problem.rating || 0;
                if (r >= 2000) diffBuckets["2000+"]++;
                else if (r >= 1600) diffBuckets["1600–1900"]++;
                else if (r >= 1200) diffBuckets["1200–1500"]++;
                else if (r > 0) diffBuckets["800–1100"]++;
            }
        }
    }

    // 112-day (16x7) solved-problems heatmap + current daily streak
    const heat = [];
    let streak = 0, longest = 0, activeDays = 0;
    for (let i = 111; i >= 0; i--) {
        const d = new Date();
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const n = solvedByDay[key] || 0;
        if (n > 0) { streak++; activeDays++; longest = Math.max(longest, streak); }
        else streak = 0;
        heat.push({ n, label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) });
    }
    const currentStreak = streak;
    const strongestTopic = Object.entries(tagCounts).sort((a, b) => b[1] - a[1])[0] || null;

    // Daily Mission from PROBLEM_DB (5 tailored problems)
    const allDb = typeof PROBLEM_DB !== "undefined" ? PROBLEM_DB.flatMap(sec => sec.problems.map(p => ({ ...p, section: sec.section }))) : [];
    const lo = Math.max(800, currRating - 200);
    const hi = currRating + 200;
    const unattempted = allDb.filter(p => !solvedIds.has(p.id));

    const trackFilter = p => {
        if (profile.track === "DSA") return ["Data Structures & DP", "Graphs & Trees", "Foundations"].includes(p.section);
        if (profile.track === "ICPC") return p.rating >= lo && p.rating <= hi;
        return p.rating >= lo && p.rating <= hi;
    };

    const missionSolvedTopics = unattempted.filter(p => trackFilter(p) && p.rating >= lo && p.rating <= hi).slice(0, 3);
    const missionUntouched = unattempted.filter(p => p.rating <= currRating + 100 && p.tags.some(t => !attemptedTags.has(t))).slice(0, 2);
    const dailyMission = [...missionSolvedTopics, ...missionUntouched].slice(0, 5);

    return {
        info, currRating, solvedCount: solvedIds.size, solvedIds,
        heat, activeDays, longest, currentStreak, strongestTopic, diffBuckets,
        dailyMission, tagCounts, tagTried,
        ratings: (cfCache && cfCache.ratings) || []
    };
}

function setDashTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".dash-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    renderTab();
}

function renderOverview(A) {
    const maxDay = Math.max(1, ...A.heat.map(h => h.n));
    const heatHtml = A.heat.map(h => {
        const lvl = h.n === 0 ? "" : "l" + Math.min(4, Math.ceil(h.n * 4 / maxDay));
        return `<div class="hm-cell ${lvl}" title="${esc(h.label)}: ${h.n} solved"></div>`;
    }).join("");

    const goalText = profile.track === "DSA"
        ? `${profile.dreamCompany || "Top Tech"} · ${profile.dreamRole || "SDE"}`
        : `${profile.dreamRating || 1600}+ Rating`;

    const missionHtml = A.dailyMission.length
        ? A.dailyMission.map(p => {
            const done = A.solvedIds.has(p.id);
            return `<div class="mission-row ${done ? "solved" : ""}">
                <span class="mission-id">${esc(p.id)}</span>
                <div class="mission-info">
                    <strong>${esc(p.name)}</strong>
                    <small>${esc(p.section)} &middot; ${esc(p.tags.slice(0, 2).join(", "))}</small>
                </div>
                <span class="mission-rating">${p.rating}</span>
                <a class="mission-btn" href="${esc(problemUrl(p.id))}" target="_blank" rel="noopener">${done ? "Solved ✓" : "Solve ↗"}</a>
            </div>`;
        }).join("")
        : `<p class="sub">Click "Refresh CF" to load your personalized Daily Mission.</p>`;

    return `
        <div class="dash-stats-grid">
            <div class="dash-stat-box"><span>Current Rating</span><strong>${A.currRating}</strong></div>
            <div class="dash-stat-box"><span>Problems Solved</span><strong>${A.solvedCount}</strong></div>
            <div class="dash-stat-box"><span>112-Day Streak</span><strong>${A.longest}d</strong></div>
            <div class="dash-stat-box"><span>Goal (${esc(profile.track)})</span><strong style="font-size:17px">${esc(goalText)}</strong></div>
        </div>

        <section class="dash-card">
            <div class="dash-card-head">
                <div>
                    <div class="dash-card-eyebrow">PROBLEM SOLVED HEATMAP</div>
                    <h2>Last 16 Weeks Activity</h2>
                    <p class="sub">${A.activeDays} active days with accepted submissions.</p>
                </div>
            </div>
            <div class="solved-heatmap">${heatHtml}</div>
            <div class="hm-legend">
                <span>16 weeks ago</span>
                <span>Only unique AC problems counted</span>
                <span>Today</span>
            </div>
        </section>

        <section class="dash-card">
            <div class="dash-card-head">
                <div>
                    <div class="dash-card-eyebrow">DAILY MISSION &middot; ${esc(profile.track)} TRACK</div>
                    <h2>Today&rsquo;s 5 Curated Targets</h2>
                    <p class="sub">Filtered for your ${A.currRating} rating (&plusmn;200) + untouched topics (&plusmn;100 &amp; below).</p>
                </div>
                <a href="sheet.html?handle=${encodeURIComponent(profile.handle)}" class="secondary" style="text-decoration:none;padding:9px 14px;border-radius:10px;">Full Sheet &rarr;</a>
            </div>
            <div class="mission-list">${missionHtml}</div>
        </section>
    `;
}

function renderProfile(A) {
    const topTags = Object.entries(A.tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxTag = topTags.length ? topTags[0][1] : 1;
    const targetProgress = profile.dreamRating ? Math.min(100, Math.round((A.currRating / profile.dreamRating) * 100)) : Math.min(100, Math.round((A.solvedCount / 150) * 100));
    const socials = profile.socials || {};
    const strongestLabel = A.strongestTopic ? `${A.strongestTopic[0]} (${A.strongestTopic[1]})` : "Need more ACs";
    const diffTotal = Math.max(1, Object.values(A.diffBuckets).reduce((a, b) => a + b, 0));

    const socialPills = [
        socials.github ? `<a class="social-pill" href="${esc(socials.github.startsWith("http") ? socials.github : "https://github.com/" + socials.github)}" target="_blank" rel="noopener">GitHub &nearr;</a>` : "",
        socials.linkedin ? `<a class="social-pill" href="${esc(socials.linkedin.startsWith("http") ? socials.linkedin : "https://linkedin.com/in/" + socials.linkedin)}" target="_blank" rel="noopener">LinkedIn &nearr;</a>` : "",
        socials.email ? `<a class="social-pill" href="mailto:${esc(socials.email)}">${esc(socials.email)}</a>` : ""
    ].filter(Boolean).join("");

    return `
    <section class="dash-card">
        <div class="dash-card-head">
            <div class="prof-identity">
                <img class="prof-avatar-lg" alt="Avatar" src="${esc(A.info.titlePhoto || A.info.avatar || "")}" />
                <div>
                    <div class="dash-card-eyebrow">COMPETITIVE PROFILE &middot; ${esc(profile.track)} TRACK</div>
                    <h2>${esc(profile.handle)} &mdash; ${esc(A.info.rank || "Unrated")}</h2>
                    <p class="sub">Rating ${A.currRating}${A.info.maxRating ? ` (Peak ${A.info.maxRating})` : ""} &middot; Discovered via ${esc(profile.source || "Direct")}</p>
                    <div class="prof-socials">${socialPills || `<span class="sub">Connect your GitHub, LinkedIn, or Email below.</span>`}</div>
                </div>
            </div>
            <a href="index.html?handle=${encodeURIComponent(profile.handle)}#workspaceSection" class="secondary" style="text-decoration:none;padding:9px 14px;border-radius:10px;">View Wrapped &rarr;</a>
        </div>

        <div class="dash-stats-grid" style="margin-bottom:18px;">
            <div class="dash-stat-box"><span>Daily Streak</span><strong>${A.currentStreak}d <small style="font-size:12px;color:var(--muted)">(best ${A.longest}d)</small></strong></div>
            <div class="dash-stat-box"><span>Current Rating</span><strong>${A.currRating}</strong></div>
            <div class="dash-stat-box"><span>Algo Problems Solved</span><strong>${A.solvedCount}</strong></div>
            <div class="dash-stat-box"><span>Strongest Topic</span><strong style="font-size:16px">${esc(strongestLabel)}</strong></div>
        </div>

        <div>
            <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted);">
                <span>${profile.dreamRating ? `Goal Progress (${A.currRating} / ${profile.dreamRating} rating)` : `Milestone Progress (${A.solvedCount} / 150 problems)`}</span>
                <strong style="color:var(--text)">${targetProgress}%</strong>
            </div>
            <div class="prog-track"><div class="prog-fill" style="width:${targetProgress}%"></div></div>
        </div>
    </section>

    <div class="prof-hero-grid">
        <section class="dash-card">
            <div class="dash-card-head">
                <div>
                    <div class="dash-card-eyebrow">TOPIC MASTERY</div>
                    <h2>Strongest Algorithmic Topics</h2>
                </div>
            </div>
            <div class="simple-table">
                ${topTags.map(([tag, cnt]) => {
                    const w = Math.max(6, Math.round((cnt / maxTag) * 100));
                    return `<div class="bar-row-dash">
                        <span style="color:var(--text);font-weight:600;">${esc(tag)}</span>
                        <div class="prog-track" style="margin:0"><div class="prog-fill" style="width:${w}%"></div></div>
                        <span style="text-align:right;font-family:'JetBrains Mono',monospace;color:var(--muted)">${cnt} AC</span>
                    </div>`;
                }).join("") || `<p class="sub">No solved tags cached yet.</p>`}
            </div>
        </section>

        <section class="dash-card">
            <div class="dash-card-head">
                <div>
                    <div class="dash-card-eyebrow">DIFFICULTY SPREAD</div>
                    <h2>Solved by Rating Tier</h2>
                </div>
            </div>
            <div class="simple-table">
                ${Object.entries(A.diffBuckets).map(([tier, cnt]) => {
                    const w = Math.max(4, Math.round((cnt / diffTotal) * 100));
                    return `<div class="bar-row-dash">
                        <span style="color:var(--text);font-weight:600;">${tier}</span>
                        <div class="prog-track" style="margin:0"><div class="prog-fill" style="width:${w}%"></div></div>
                        <span style="text-align:right;font-family:'JetBrains Mono',monospace;color:var(--muted)">${cnt}</span>
                    </div>`;
                }).join("")}
            </div>
        </section>
    </div>

    <section class="dash-card">
        <div class="dash-card-head">
            <div>
                <div class="dash-card-eyebrow">CONNECT ACCOUNTS</div>
                <h2>GitHub, LinkedIn &amp; Email</h2>
                <p class="sub">Save your developer links to complete your ProSolve profile.</p>
            </div>
        </div>
        <div class="social-form">
            <input id="socGithub" placeholder="GitHub username or URL" value="${esc(socials.github || "")}" />
            <input id="socLinkedin" placeholder="LinkedIn handle or URL" value="${esc(socials.linkedin || "")}" />
            <input id="socEmail" placeholder="Email address" value="${esc(socials.email || "")}" />
        </div>
        <div style="margin-top:12px;display:flex;align-items:center;gap:12px;">
            <button type="button" class="primary" onclick="saveProfileSocials()">Save Links</button>
            <span id="socSaveMsg" class="sub" style="margin:0;"></span>
        </div>
    </section>`;
}

function saveProfileSocials() {
    profile.socials = {
        github: document.getElementById("socGithub").value.trim(),
        linkedin: document.getElementById("socLinkedin").value.trim(),
        email: document.getElementById("socEmail").value.trim()
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    try {
        const db = JSON.parse(localStorage.getItem(USERS_DB_KEY) || "{}");
        db[profile.handle.toLowerCase()] = profile;
        localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
    } catch (e) { }
    renderTab();
    const msg = document.getElementById("socSaveMsg");
    if (msg) {
        msg.style.color = "var(--good)";
        msg.textContent = "Saved!";
    }
}

function renderContest(A) {
    const recent = A.ratings.slice(-8).reverse();
    const bestRank = A.ratings.length ? Math.min(...A.ratings.map(r => r.rank)) : null;
    const modeNote = profile.track === "DSA"
        ? "DSA Track: Focus on timed 45-minute mock interview rounds alongside Div.2 A/B/C speed."
        : profile.track === "ICPC"
            ? "ICPC Track: Practice 5-hour virtual team contests and fast implementation."
            : "Upskill Track: Compete in Div.2 / Div.3 rounds and upsolve +1 problem after each contest.";

    return `<section class="dash-card">
        <div class="dash-card-head">
            <div>
                <div class="dash-card-eyebrow">CONTEST &amp; READINESS</div>
                <h2>${A.ratings.length} Rated Contests${bestRank ? ` &middot; Best Rank #${bestRank}` : ""}</h2>
                <p class="sub">${esc(modeNote)}</p>
            </div>
        </div>
        <div class="simple-table">
            ${recent.map(r => {
                const d = r.newRating - r.oldRating;
                return `<div class="simple-row">
                    <span>${esc(r.contestName)} <small style="color:var(--muted)">(#${r.rank})</small></span>
                    <span class="${d >= 0 ? "delta-pos" : "delta-neg"}">${d >= 0 ? "+" : ""}${d} &rarr; ${r.newRating}</span>
                </div>`;
            }).join("") || `<div class="simple-row"><span>No rated contests found yet.</span></div>`}
        </div>
    </section>`;
}

function renderCommunity() {
    let posts = [];
    try { posts = JSON.parse(localStorage.getItem(COMMUNITY_KEY) || "[]"); } catch (e) { }
    return `<section class="dash-card">
        <div class="dash-card-head">
            <div>
                <div class="dash-card-eyebrow">COMMUNITY SOLUTIONS HUB</div>
                <h2>Share Contest Approaches &amp; Video Walkthroughs</h2>
                <p class="sub">Help fellow solvers by posting clean explanations or video links for recent Codeforces problems (any language).</p>
            </div>
        </div>
        <div class="community-form">
            <input id="commProblem" placeholder="Problem (e.g. 1352C - K-th Not Divisible)" />
            <input id="commLang" placeholder="Language / Video URL (e.g. C++20 or YouTube)" />
            <textarea id="commBody" placeholder="Key intuition or approach summary..."></textarea>
            <button type="button" class="primary" onclick="postCommunityNote()">Publish Note</button>
        </div>
        <div class="simple-table" style="margin-top:18px;">
            ${posts.map(p => `<div class="simple-row" style="flex-direction:column;align-items:flex-start;">
                <strong>${esc(p.problem)} <small style="color:var(--accent)">(${esc(p.lang)}) · by ${esc(p.author)}</small></strong>
                <span style="color:var(--muted)">${esc(p.body)}</span>
            </div>`).join("") || `<div class="simple-row"><span>No community posts yet. Be the first to share an intuition!</span></div>`}
        </div>
    </section>`;
}

function postCommunityNote() {
    const problem = document.getElementById("commProblem").value.trim();
    const lang = document.getElementById("commLang").value.trim() || "C++";
    const body = document.getElementById("commBody").value.trim();
    if (!problem || !body) return;
    let posts = [];
    try { posts = JSON.parse(localStorage.getItem(COMMUNITY_KEY) || "[]"); } catch (e) { }
    posts.unshift({ problem, lang, body, author: profile.handle, ts: Date.now() });
    localStorage.setItem(COMMUNITY_KEY, JSON.stringify(posts.slice(0, 20)));
    renderTab();
}

function renderSettings() {
    return `<section class="dash-card">
        <div class="dash-card-head">
            <div>
                <div class="dash-card-eyebrow">SETTINGS</div>
                <h2>Account &amp; Track Preferences</h2>
                <p class="sub">Logged in as <strong>${esc(profile.handle)}</strong> (${esc(profile.track)} track).</p>
            </div>
        </div>
        <div class="simple-table">
            <div class="simple-row">
                <span>Switch Track</span>
                <div style="display:flex;gap:8px;">
                    <button type="button" class="secondary" onclick="switchTrack('ICPC')">ICPC</button>
                    <button type="button" class="secondary" onclick="switchTrack('DSA')">DSA</button>
                    <button type="button" class="secondary" onclick="switchTrack('Upskill')">Upskill</button>
                </div>
            </div>
            <div class="simple-row">
                <span>Session</span>
                <button type="button" class="secondary" onclick="logoutProSolve()">Log Out / Switch Handle</button>
            </div>
        </div>
    </section>`;
}

function switchTrack(t) {
    profile.track = t;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    try {
        const db = JSON.parse(localStorage.getItem(USERS_DB_KEY) || "{}");
        db[profile.handle.toLowerCase()] = profile;
        localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
    } catch (e) { }
    renderTopbar();
    renderTab();
}

function logoutProSolve() {
    localStorage.removeItem(PROFILE_KEY);
    location.href = "onboarding.html";
}

function renderTab() {
    const A = analyzeUser();
    const el = document.getElementById("dashContent");
    if (activeTab === "overview") el.innerHTML = renderOverview(A);
    else if (activeTab === "profile") el.innerHTML = renderProfile(A);
    else if (activeTab === "contest") el.innerHTML = renderContest(A);
    else if (activeTab === "community") el.innerHTML = renderCommunity();
    else if (activeTab === "settings") el.innerHTML = renderSettings();
}

// Startup: zero-lag localStorage login
profile = loadSession();
if (!profile) {
    location.replace("onboarding.html");
} else {
    cfCache = loadCache(profile.handle);
    renderTopbar();
    renderTab();
    if (!cfCache) refreshDashboardCF(true);
}
