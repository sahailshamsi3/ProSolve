/* ===== Hero: Three.js Stardust Field, Glowing 3D Sphere, Tilt Showcase & Scroll Rail ===== */
(function initHero() {
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Demo CTA helper
    window.tryDemoHero = function () {
        const target = $("workspaceSection");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => quickTry("tourist"), 380);
    };

    // 2. Scroll-triggered reveal
    const revealEls = document.querySelectorAll(".reveal-on-scroll");
    if ("IntersectionObserver" in window && revealEls.length) {
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    io.unobserve(entry.target);
                }
            }
        }, { threshold: 0.12 });
        revealEls.forEach(el => io.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add("is-visible"));
    }

    // 3. Right-edge vertical scroll rail active indicator
    const railDots = document.querySelectorAll(".rail-dot");
    if ("IntersectionObserver" in window && railDots.length) {
        const sectionObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    const id = entry.target.id;
                    railDots.forEach(d => d.classList.toggle("active", d.dataset.section === id));
                }
            }
        }, { threshold: 0.35 });
        ["heroStage", "aboutSection", "workspaceSection"].forEach(id => {
            const el = $(id);
            if (el) sectionObserver.observe(el);
        });
    }

    // 4. Three.js 3D Floating Stardust Background (when Three.js CDN is available)
    const threeCanvas = $("threeBg");
    if (threeCanvas && typeof THREE !== "undefined" && !reducedMotion) {
        try {
            const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas, alpha: true, antialias: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(window.innerWidth, window.innerHeight);

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
            camera.position.z = 5;

            const count = 420;
            const positions = new Float32Array(count * 3);
            const colors = new Float32Array(count * 3);
            const palette = [new THREE.Color("#ffffff"), new THREE.Color("#e4e4e7"), new THREE.Color("#a1a1aa"), new THREE.Color("#ffffff")];

            for (let i = 0; i < count; i++) {
                positions[i * 3] = (Math.random() - 0.5) * 18;
                positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
                const col = palette[i % palette.length];
                colors[i * 3] = col.r;
                colors[i * 3 + 1] = col.g;
                colors[i * 3 + 2] = col.b;
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
            geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.045,
                vertexColors: true,
                transparent: true,
                opacity: 0.72
            });
            const stars = new THREE.Points(geo, mat);
            scene.add(stars);

            let mx = 0, my = 0;
            window.addEventListener("mousemove", e => {
                mx = (e.clientX / window.innerWidth - 0.5) * 0.4;
                my = (e.clientY / window.innerHeight - 0.5) * 0.4;
            }, { passive: true });

            window.addEventListener("resize", () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });

            (function animateThree() {
                stars.rotation.y += 0.0008;
                stars.rotation.x += 0.0003;
                camera.position.x += (mx - camera.position.x) * 0.03;
                camera.position.y += (-my - camera.position.y) * 0.03;
                renderer.render(scene, camera);
                requestAnimationFrame(animateThree);
            })();
        } catch (e) { }
    }

    // 5. Tilted Showcase Mouse Parallax + Glowing 3D ASCII Sphere
    const showcase = $("heroShowcase");
    const canvas = $("asciiSphere");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const size = 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const points = [];
    const totalPts = 720;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < totalPts; i++) {
        const y = 1 - (i / (totalPts - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        points.push({ x: Math.cos(theta) * radiusAtY, y, z: Math.sin(theta) * radiusAtY });
    }

    const glyphs = [".", ",", ":", ";", "^", "+", "*"];
    let angleY = 0.4;
    let angleX = 0.25;
    let targetTiltX = 0;
    let targetTiltY = 0;

    window.addEventListener("mousemove", (e) => {
        const nx = (e.clientX / window.innerWidth - 0.5);
        const ny = (e.clientY / window.innerHeight - 0.5);
        targetTiltY = nx * 0.5;
        targetTiltX = ny * 0.4;
        if (showcase && !reducedMotion && window.innerWidth > 900) {
            showcase.style.transform = `perspective(1200px) rotateY(${(-9 + nx * 5).toFixed(2)}deg) rotateX(${(-ny * 4).toFixed(2)}deg) rotateZ(-2.5deg)`;
        }
    }, { passive: true });

    function drawSphere() {
        ctx.clearRect(0, 0, size, size);
        ctx.font = "600 12px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (!reducedMotion) {
            angleY += 0.0055;
            angleX += (0.28 + targetTiltX - angleX) * 0.04;
        }

        const effectiveY = angleY + targetTiltY;
        const cosY = Math.cos(effectiveY);
        const sinY = Math.sin(effectiveY);
        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);

        const R = 172;
        const cx = size / 2;
        const cy = size / 2;

        const projected = [];
        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            const x1 = p.x * cosY - p.z * sinY;
            const z1 = p.z * cosY + p.x * sinY;
            const y2 = p.y * cosX - z1 * sinX;
            const z2 = z1 * cosX + p.y * sinX;

            const band = Math.abs(x1 * 0.62 + y2 * 0.78);
            if (z2 < -0.25 || band < 0.13) continue;

            const depth = (z2 + 1) / 2;
            projected.push({ sx: cx + x1 * R, sy: cy + y2 * R, depth });
        }

        projected.sort((a, b) => a.depth - b.depth);

        // Pure white sphere with luminous white spots
        ctx.shadowColor = "#ffffff";
        for (let i = 0; i < projected.length; i++) {
            const pt = projected[i];
            const glyphIdx = Math.min(glyphs.length - 1, Math.floor(pt.depth * glyphs.length));
            const alpha = (0.28 + pt.depth * 0.72).toFixed(2);
            ctx.shadowBlur = pt.depth > 0.6 ? 12 : 0;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.fillText(glyphs[glyphIdx], pt.sx, pt.sy);
        }
        ctx.shadowBlur = 0;

        if (!reducedMotion) requestAnimationFrame(drawSphere);
    }

    drawSphere();

    // 6. Conway's Game of Life Simulation
    const golCanvas = $("golCanvas");
    if (!golCanvas) return;
    const gCtx = golCanvas.getContext("2d");
    const cellSize = 10;
    const cols = Math.floor(golCanvas.width / cellSize);
    const rows = Math.floor(golCanvas.height / cellSize);
    let grid = Array.from({ length: rows }, () => Array(cols).fill(0));
    let golRunning = !reducedMotion;
    let golGenCount = 0;

    function updateGenLabel() {
        const el = $("golGen");
        if (el) el.textContent = `GEN ${golGenCount}`;
    }

    window.seedGolGlider = function () {
        grid = Array.from({ length: rows }, () => Array(cols).fill(0));
        const gun = [
            [5,1],[5,2],[6,1],[6,2],
            [5,11],[6,11],[7,11],[4,12],[8,12],[3,13],[9,13],[3,14],[9,14],
            [6,15],[4,16],[8,16],[5,17],[6,17],[7,17],[6,18],
            [3,21],[4,21],[5,21],[3,22],[4,22],[5,22],[2,23],[6,23],[1,25],[2,25],[6,25],[7,25],
            [3,35],[4,35],[3,36],[4,36]
        ];
        const ox = Math.max(2, Math.floor(cols / 2) - 24);
        const oy = 3;
        for (const [r, c] of gun) {
            if (r + oy < rows && c + ox < cols) grid[r + oy][c + ox] = 1;
        }
        golGenCount = 0;
        updateGenLabel();
        drawGol();
    };

    window.randomizeGol = function () {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                grid[r][c] = Math.random() < 0.24 ? 1 : 0;
            }
        }
        golGenCount = 0;
        updateGenLabel();
        drawGol();
    };

    window.toggleGol = function () {
        golRunning = !golRunning;
        const btn = $("golToggleBtn");
        if (btn) btn.textContent = golRunning ? "Pause" : "Play";
    };

    function stepGol() {
        const next = Array.from({ length: rows }, () => Array(cols).fill(0));
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let n = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (!dr && !dc) continue;
                        const nr = (r + dr + rows) % rows;
                        const nc = (c + dc + cols) % cols;
                        n += grid[nr][nc];
                    }
                }
                next[r][c] = grid[r][c] ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0);
            }
        }
        grid = next;
        golGenCount++;
        updateGenLabel();
    }

    function drawGol() {
        gCtx.fillStyle = "#000000";
        gCtx.fillRect(0, 0, golCanvas.width, golCanvas.height);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (grid[r][c]) {
                    gCtx.fillStyle = "rgba(255, 255, 255, 0.88)";
                    gCtx.fillRect(c * cellSize + 1, r * cellSize + 1, cellSize - 2, cellSize - 2);
                }
            }
        }
    }

    golCanvas.addEventListener("click", (e) => {
        const rect = golCanvas.getBoundingClientRect();
        const c = Math.floor(((e.clientX - rect.left) / rect.width) * cols);
        const r = Math.floor(((e.clientY - rect.top) / rect.height) * rows);
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = (r + dr + rows) % rows;
                const nc = (c + dc + cols) % cols;
                grid[nr][nc] = 1;
            }
        }
        drawGol();
    });

    seedGolGlider();
    setInterval(() => {
        if (golRunning) {
            stepGol();
            drawGol();
        }
    }, 95);
})();
