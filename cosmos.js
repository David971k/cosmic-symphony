/* ═══════════════════════════════════════════════════════════════
   COSMIC SYMPHONY — Interactive Universe Engine
   A generative art + music experience
   ═══════════════════════════════════════════════════════════════ */

(() => {
    'use strict';

    // ─── Canvas Setup ─────────────────────────────────────────
    const canvas = document.getElementById('cosmicCanvas');
    const ctx = canvas.getContext('2d');
    let W, H;

    function resize() {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // ─── State ────────────────────────────────────────────────
    const state = {
        mouse: { x: W / 2, y: H / 2, px: W / 2, py: H / 2, down: false, holdTime: 0 },
        mode: 'galaxy',
        running: false,
        audioEnabled: false,
        time: 0,
        energy: 100,
    };

    // ─── Color Palettes ───────────────────────────────────────
    const palettes = {
        galaxy: ['#ff2d95', '#8b5cf6', '#00d4ff', '#06ffc7', '#ffd700'],
        nebula: ['#ff006e', '#fb5607', '#ffbe0b', '#8338ec', '#3a86ff'],
        blackhole: ['#0ff', '#f0f', '#ff0', '#fff', '#8b5cf6'],
        aurora: ['#00ff87', '#60efff', '#0061ff', '#ff00c8', '#ffeb3b'],
        genesis: ['#ff4500', '#ff6b35', '#ffd700', '#fff', '#00d4ff'],
    };

    // ─── Stars Background ─────────────────────────────────────
    const stars = [];
    const STAR_COUNT = 800;

    function createStars() {
        for (let i = 0; i < STAR_COUNT; i++) {
            stars.push({
                x: Math.random() * W,
                y: Math.random() * H,
                size: Math.random() * 2 + 0.3,
                brightness: Math.random(),
                twinkleSpeed: Math.random() * 0.03 + 0.005,
                twinkleOffset: Math.random() * Math.PI * 2,
                layer: Math.floor(Math.random() * 3),
            });
        }
    }
    createStars();

    function drawStars() {
        for (const star of stars) {
            const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(state.time * star.twinkleSpeed + star.twinkleOffset));
            const alpha = star.brightness * twinkle;
            const parallaxFactor = (star.layer + 1) * 0.0003;
            const dx = (state.mouse.x - W / 2) * parallaxFactor;
            const dy = (state.mouse.y - H / 2) * parallaxFactor;
            let sx = star.x + dx;
            let sy = star.y + dy;
            if (sx < 0) sx += W; if (sx > W) sx -= W;
            if (sy < 0) sy += H; if (sy > H) sy -= H;

            ctx.beginPath();
            ctx.arc(sx, sy, star.size * twinkle, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(220, 230, 255, ${alpha})`;
            ctx.fill();

            if (star.size > 1.5 && twinkle > 0.85) {
                ctx.beginPath();
                ctx.arc(sx, sy, star.size * 3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(200, 220, 255, ${alpha * 0.08})`;
                ctx.fill();
            }
        }
    }

    // ─── Particle System ──────────────────────────────────────
    const particles = [];
    const MAX_PARTICLES = 4000;

    class Particle {
        constructor(x, y, opts = {}) {
            this.x = x;
            this.y = y;
            this.vx = opts.vx || (Math.random() - 0.5) * 2;
            this.vy = opts.vy || (Math.random() - 0.5) * 2;
            this.size = opts.size || Math.random() * 3 + 1;
            this.life = opts.life || 1;
            this.decay = opts.decay || Math.random() * 0.003 + 0.001;
            this.color = opts.color || palettes[state.mode][Math.floor(Math.random() * palettes[state.mode].length)];
            this.trail = opts.trail || false;
            this.trailPositions = [];
            this.maxTrail = opts.maxTrail || 8;
            this.gravity = opts.gravity || 0;
            this.friction = opts.friction || 0.998;
            this.glow = opts.glow || false;
            this.angle = opts.angle || 0;
            this.spin = opts.spin || 0;
            this.pulseSpeed = Math.random() * 0.05 + 0.02;
            this.pulseOffset = Math.random() * Math.PI * 2;
        }

        update() {
            if (this.trail) {
                this.trailPositions.unshift({ x: this.x, y: this.y });
                if (this.trailPositions.length > this.maxTrail) this.trailPositions.pop();
            }

            this.vx *= this.friction;
            this.vy *= this.friction;
            this.vy += this.gravity;
            this.x += this.vx;
            this.y += this.vy;
            this.life -= this.decay;
            this.angle += this.spin;

            // Mouse gravity
            const dx = state.mouse.x - this.x;
            const dy = state.mouse.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 300 && dist > 5) {
                const force = state.mode === 'blackhole' ? 0.8 : 0.15;
                const strength = force / (dist * 0.5);
                this.vx += dx * strength;
                this.vy += dy * strength;
            }
        }

        draw() {
            if (this.life <= 0) return;
            const pulse = 0.7 + 0.3 * Math.sin(state.time * this.pulseSpeed + this.pulseOffset);
            const alpha = this.life * pulse;
            const size = this.size * (0.5 + this.life * 0.5) * pulse;

            // Trail
            if (this.trail && this.trailPositions.length > 1) {
                ctx.beginPath();
                ctx.moveTo(this.trailPositions[0].x, this.trailPositions[0].y);
                for (let i = 1; i < this.trailPositions.length; i++) {
                    ctx.lineTo(this.trailPositions[i].x, this.trailPositions[i].y);
                }
                ctx.strokeStyle = this.color.replace(')', `, ${alpha * 0.3})`).replace('rgb', 'rgba');
                ctx.lineWidth = size * 0.5;
                ctx.stroke();
            }

            // Glow
            if (this.glow && size > 1) {
                const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, size * 4);
                grad.addColorStop(0, hexToRGBA(this.color, alpha * 0.3));
                grad.addColorStop(1, hexToRGBA(this.color, 0));
                ctx.beginPath();
                ctx.arc(this.x, this.y, size * 4, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
            }

            // Core
            ctx.beginPath();
            ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
            ctx.fillStyle = hexToRGBA(this.color, alpha);
            ctx.fill();
        }

        isDead() {
            return this.life <= 0 || this.x < -100 || this.x > W + 100 || this.y < -100 || this.y > H + 100;
        }
    }

    // ─── Shooting Stars ───────────────────────────────────────
    const shootingStars = [];

    function spawnShootingStar() {
        if (Math.random() > 0.003) return;
        const startX = Math.random() * W;
        const startY = Math.random() * H * 0.4;
        const angle = Math.random() * 0.5 + 0.3;
        const speed = Math.random() * 8 + 6;
        shootingStars.push({
            x: startX, y: startY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            trail: [],
        });
    }

    function updateShootingStars() {
        for (let i = shootingStars.length - 1; i >= 0; i--) {
            const s = shootingStars[i];
            s.trail.unshift({ x: s.x, y: s.y });
            if (s.trail.length > 20) s.trail.pop();
            s.x += s.vx;
            s.y += s.vy;
            s.life -= 0.015;
            if (s.life <= 0) { shootingStars.splice(i, 1); continue; }

            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            for (let j = 0; j < s.trail.length; j++) {
                ctx.lineTo(s.trail[j].x, s.trail[j].y);
            }
            const grad = ctx.createLinearGradient(s.x, s.y, s.trail[s.trail.length - 1]?.x || s.x, s.trail[s.trail.length - 1]?.y || s.y);
            grad.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    // ─── Mode-Specific Emitters ───────────────────────────────
    function emitGalaxy() {
        if (particles.length > MAX_PARTICLES) return;
        for (let i = 0; i < 2; i++) {
            const angle = state.time * 0.01 + Math.random() * Math.PI * 2;
            const radius = Math.random() * 150 + 50;
            const spiralX = state.mouse.x + Math.cos(angle) * radius;
            const spiralY = state.mouse.y + Math.sin(angle) * radius;
            const tangentVx = -Math.sin(angle) * 1.5;
            const tangentVy = Math.cos(angle) * 1.5;
            particles.push(new Particle(spiralX, spiralY, {
                vx: tangentVx + (Math.random() - 0.5) * 0.5,
                vy: tangentVy + (Math.random() - 0.5) * 0.5,
                size: Math.random() * 2.5 + 0.5,
                life: 1,
                decay: 0.004,
                trail: true,
                maxTrail: 6,
                glow: Math.random() > 0.7,
                friction: 0.995,
            }));
        }
    }

    function emitNebula() {
        if (particles.length > MAX_PARTICLES) return;
        for (let i = 0; i < 3; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 100;
            particles.push(new Particle(
                state.mouse.x + Math.cos(angle) * dist,
                state.mouse.y + Math.sin(angle) * dist,
                {
                    vx: (Math.random() - 0.5) * 1.5,
                    vy: (Math.random() - 0.5) * 1.5,
                    size: Math.random() * 6 + 2,
                    life: 1,
                    decay: 0.002,
                    glow: true,
                    friction: 0.99,
                }
            ));
        }
    }

    function emitBlackhole() {
        if (particles.length > MAX_PARTICLES) return;
        // Accretion disk
        for (let i = 0; i < 4; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 250 + 150;
            particles.push(new Particle(
                state.mouse.x + Math.cos(angle) * radius,
                state.mouse.y + Math.sin(angle) * radius,
                {
                    vx: -Math.sin(angle) * 3 + (Math.random() - 0.5),
                    vy: Math.cos(angle) * 3 + (Math.random() - 0.5),
                    size: Math.random() * 2 + 0.5,
                    life: 1,
                    decay: 0.003,
                    trail: true,
                    maxTrail: 12,
                    glow: true,
                    friction: 0.998,
                }
            ));
        }
    }

    function emitAurora() {
        if (particles.length > MAX_PARTICLES) return;
        const wave = Math.sin(state.time * 0.02) * 100;
        for (let i = 0; i < 3; i++) {
            const x = Math.random() * W;
            const y = H * 0.3 + Math.sin(x * 0.005 + state.time * 0.01) * 80 + wave;
            particles.push(new Particle(x, y, {
                vx: (Math.random() - 0.5) * 0.5,
                vy: -Math.random() * 2 - 0.5,
                size: Math.random() * 8 + 3,
                life: 1,
                decay: 0.003,
                glow: true,
                friction: 0.995,
            }));
        }
    }

    function emitGenesis() {
        if (particles.length > MAX_PARTICLES) return;
        // Big bang style
        if (Math.random() > 0.5) {
            const cx = W / 2 + (Math.random() - 0.5) * 200;
            const cy = H / 2 + (Math.random() - 0.5) * 200;
            for (let i = 0; i < 5; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 3 + 1;
                particles.push(new Particle(cx, cy, {
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    size: Math.random() * 4 + 1,
                    life: 1,
                    decay: 0.003,
                    trail: true,
                    maxTrail: 10,
                    glow: true,
                    friction: 0.997,
                    gravity: 0.01,
                }));
            }
        }
    }

    const emitters = { galaxy: emitGalaxy, nebula: emitNebula, blackhole: emitBlackhole, aurora: emitAurora, genesis: emitGenesis };

    // ─── Supernova Effect ─────────────────────────────────────
    function supernova(x, y) {
        const count = 200;
        const palette = palettes[state.mode];
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
            const speed = Math.random() * 8 + 2;
            const color = palette[Math.floor(Math.random() * palette.length)];
            particles.push(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: Math.random() * 4 + 1,
                life: 1,
                decay: Math.random() * 0.008 + 0.003,
                trail: true,
                maxTrail: 10,
                glow: true,
                color,
                friction: 0.99,
            }));
        }
        // Shockwave ring
        shockwaves.push({ x, y, radius: 0, maxRadius: 350, life: 1, color: palette[0] });

        // Audio burst
        if (state.audioEnabled) cosmicAudio.burst();
    }

    // ─── Shockwaves ───────────────────────────────────────────
    const shockwaves = [];

    function updateShockwaves() {
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.radius += 6;
            sw.life -= 0.02;
            if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }

            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = hexToRGBA(sw.color, sw.life * 0.5);
            ctx.lineWidth = 3 * sw.life;
            ctx.stroke();

            // Inner glow
            const grad = ctx.createRadialGradient(sw.x, sw.y, sw.radius * 0.8, sw.x, sw.y, sw.radius);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            grad.addColorStop(1, hexToRGBA(sw.color, sw.life * 0.1));
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
        }
    }

    // ─── Black Hole Visual ────────────────────────────────────
    function drawBlackhole() {
        if (state.mode !== 'blackhole') return;
        const cx = state.mouse.x;
        const cy = state.mouse.y;
        const pulse = 1 + Math.sin(state.time * 0.05) * 0.1;
        const baseR = 30 * pulse;

        // Event horizon
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 4);
        grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        grad.addColorStop(0.3, 'rgba(0, 0, 0, 0.95)');
        grad.addColorStop(0.5, 'rgba(20, 0, 40, 0.4)');
        grad.addColorStop(0.7, 'rgba(139, 92, 246, 0.1)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 4, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Gravitational lensing ring
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200, 160, 255, ${0.3 + Math.sin(state.time * 0.03) * 0.15})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Photon ring
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 2.2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 212, 255, ${0.15 + Math.sin(state.time * 0.07) * 0.1})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Distortion lines
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2 + state.time * 0.01;
            const r1 = baseR * 2;
            const r2 = baseR * 5;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
            const cpAngle = angle + 0.5;
            ctx.quadraticCurveTo(
                cx + Math.cos(cpAngle) * (r1 + r2) * 0.5,
                cy + Math.sin(cpAngle) * (r1 + r2) * 0.5,
                cx + Math.cos(angle + 0.3) * r2,
                cy + Math.sin(angle + 0.3) * r2
            );
            ctx.strokeStyle = `rgba(139, 92, 246, ${0.1})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    }

    // ─── Nebula Background Clouds ─────────────────────────────
    function drawNebulaBackground() {
        if (state.mode !== 'nebula' && state.mode !== 'aurora') return;
        const t = state.time * 0.002;
        for (let i = 0; i < 3; i++) {
            const x = W * (0.3 + 0.4 * Math.sin(t + i * 2.1));
            const y = H * (0.3 + 0.4 * Math.cos(t * 0.7 + i * 1.7));
            const radius = 200 + Math.sin(t + i) * 50;
            const palette = palettes[state.mode];
            const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
            grad.addColorStop(0, hexToRGBA(palette[i % palette.length], 0.06));
            grad.addColorStop(0.5, hexToRGBA(palette[(i + 1) % palette.length], 0.02));
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
        }
    }

    // ─── Genesis Central Glow ─────────────────────────────────
    function drawGenesisCore() {
        if (state.mode !== 'genesis') return;
        const pulse = 1 + Math.sin(state.time * 0.04) * 0.3;
        const r = 80 * pulse;
        const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
        grad.addColorStop(0.3, 'rgba(255, 200, 50, 0.06)');
        grad.addColorStop(0.6, 'rgba(255, 69, 0, 0.03)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
    }

    // ─── Mouse Aura ───────────────────────────────────────────
    function drawMouseAura() {
        const palette = palettes[state.mode];
        const pulse = 1 + Math.sin(state.time * 0.05) * 0.2;
        const r = (state.mode === 'blackhole' ? 10 : 60) * pulse;

        const grad = ctx.createRadialGradient(state.mouse.x, state.mouse.y, 0, state.mouse.x, state.mouse.y, r);
        grad.addColorStop(0, hexToRGBA(palette[0], 0.15));
        grad.addColorStop(0.5, hexToRGBA(palette[1], 0.05));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.beginPath();
        ctx.arc(state.mouse.x, state.mouse.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
    }

    // ─── Connection Lines Between Close Particles ─────────────
    function drawConnections() {
        const maxDist = 80;
        const maxCheck = Math.min(particles.length, 300);
        for (let i = 0; i < maxCheck; i++) {
            for (let j = i + 1; j < maxCheck; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < maxDist) {
                    const alpha = (1 - dist / maxDist) * 0.08 * particles[i].life * particles[j].life;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(150, 180, 255, ${alpha})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }
    }

    // ─── Time Warp Pulse ──────────────────────────────────────
    let warpPulse = null;

    function triggerWarp() {
        warpPulse = { radius: 0, maxRadius: Math.max(W, H), life: 1 };
        for (const p of particles) {
            const dx = p.x - W / 2;
            const dy = p.y - H / 2;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                p.vx += (dx / dist) * 3;
                p.vy += (dy / dist) * 3;
            }
        }
        if (state.audioEnabled) cosmicAudio.warp();
    }

    function updateWarpPulse() {
        if (!warpPulse) return;
        warpPulse.radius += 12;
        warpPulse.life -= 0.012;
        if (warpPulse.life <= 0) { warpPulse = null; return; }

        ctx.beginPath();
        ctx.arc(W / 2, H / 2, warpPulse.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${warpPulse.life * 0.3})`;
        ctx.lineWidth = 4 * warpPulse.life;
        ctx.stroke();

        const grad = ctx.createRadialGradient(W / 2, H / 2, warpPulse.radius - 20, W / 2, H / 2, warpPulse.radius + 20);
        grad.addColorStop(0, 'rgba(100, 150, 255, 0)');
        grad.addColorStop(0.5, `rgba(100, 150, 255, ${warpPulse.life * 0.06})`);
        grad.addColorStop(1, 'rgba(100, 150, 255, 0)');
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, warpPulse.radius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.lineWidth = 40;
        ctx.stroke();
    }

    // ─── Cosmic Audio Engine ──────────────────────────────────
    const cosmicAudio = {
        ctx: null,
        masterGain: null,
        droneOsc: [],
        lfo: null,
        reverb: null,
        isPlaying: false,

        async init() {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0;
            this.masterGain.connect(this.ctx.destination);

            // Create reverb via convolution
            this.reverb = this.ctx.createConvolver();
            const reverbBuffer = this.ctx.createBuffer(2, this.ctx.sampleRate * 3, this.ctx.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const data = reverbBuffer.getChannelData(ch);
                for (let i = 0; i < data.length; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.5);
                }
            }
            this.reverb.buffer = reverbBuffer;

            const reverbGain = this.ctx.createGain();
            reverbGain.gain.value = 0.3;
            this.reverb.connect(reverbGain);
            reverbGain.connect(this.masterGain);

            // LFO for tremolo
            this.lfo = this.ctx.createOscillator();
            this.lfo.frequency.value = 0.1;
            this.lfo.type = 'sine';
            const lfoGain = this.ctx.createGain();
            lfoGain.gain.value = 0.15;
            this.lfo.connect(lfoGain);
            this.lfo.start();

            // Ambient drones
            const notes = [55, 82.5, 110, 165, 220]; // A1, E2, A2, E3, A3
            for (const freq of notes) {
                const osc = this.ctx.createOscillator();
                osc.type = 'sine';
                osc.frequency.value = freq;

                const oscGain = this.ctx.createGain();
                oscGain.gain.value = 0.04;

                lfoGain.connect(oscGain.gain);
                osc.connect(oscGain);
                oscGain.connect(this.reverb);
                oscGain.connect(this.masterGain);
                osc.start();

                this.droneOsc.push({ osc, gain: oscGain });
            }

            // Sub bass
            const sub = this.ctx.createOscillator();
            sub.type = 'sine';
            sub.frequency.value = 36.7;
            const subGain = this.ctx.createGain();
            subGain.gain.value = 0.06;
            sub.connect(subGain);
            subGain.connect(this.masterGain);
            sub.start();
            this.droneOsc.push({ osc: sub, gain: subGain });
        },

        start() {
            if (!this.ctx) return;
            this.isPlaying = true;
            this.masterGain.gain.linearRampToValueAtTime(0.6, this.ctx.currentTime + 2);
        },

        stop() {
            if (!this.ctx) return;
            this.isPlaying = false;
            this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1);
        },

        burst() {
            if (!this.ctx || !this.isPlaying) return;
            const osc = this.ctx.createOscillator();
            osc.type = 'sine';
            const baseFreq = 200 + Math.random() * 600;
            osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 1.5);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.5);

            osc.connect(gain);
            gain.connect(this.reverb);
            gain.connect(this.masterGain);
            osc.start();
            osc.stop(this.ctx.currentTime + 1.5);

            // Noise burst
            const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
            const noiseData = noiseBuffer.getChannelData(0);
            for (let i = 0; i < noiseData.length; i++) noiseData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseData.length, 3);
            const noise = this.ctx.createBufferSource();
            noise.buffer = noiseBuffer;
            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.08, this.ctx.currentTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
            noise.connect(noiseGain);
            noiseGain.connect(this.reverb);
            noise.start();
        },

        warp() {
            if (!this.ctx || !this.isPlaying) return;
            const osc = this.ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(30, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.3);
            osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 2);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 2);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.reverb);
            osc.start();
            osc.stop(this.ctx.currentTime + 2);
        },

        updateMood() {
            if (!this.ctx || !this.isPlaying) return;
            const modeFreqs = {
                galaxy: [55, 82.5, 110, 165, 220],
                nebula: [60, 90, 120, 180, 240],
                blackhole: [36.7, 55, 73.4, 110, 146.8],
                aurora: [65.4, 98, 130.8, 196, 261.6],
                genesis: [49, 73.4, 98, 146.8, 196],
            };
            const freqs = modeFreqs[state.mode];
            this.droneOsc.forEach((d, i) => {
                if (i < freqs.length) {
                    d.osc.frequency.linearRampToValueAtTime(freqs[i], this.ctx.currentTime + 2);
                }
            });
        },

        playNote() {
            if (!this.ctx || !this.isPlaying) return;
            const scales = {
                galaxy: [220, 261.6, 293.7, 349.2, 392, 440, 523.3],
                nebula: [233.1, 261.6, 311.1, 349.2, 415.3, 466.2, 523.3],
                blackhole: [196, 233.1, 261.6, 293.7, 349.2, 392, 466.2],
                aurora: [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3],
                genesis: [220, 277.2, 329.6, 370, 415.3, 466.2, 554.4],
            };
            const scale = scales[state.mode];
            const freq = scale[Math.floor(Math.random() * scale.length)];
            const osc = this.ctx.createOscillator();
            osc.type = Math.random() > 0.5 ? 'sine' : 'triangle';
            osc.frequency.value = freq;

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.08, this.ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2);

            osc.connect(gain);
            gain.connect(this.reverb);
            gain.connect(this.masterGain);
            osc.start();
            osc.stop(this.ctx.currentTime + 2);
        }
    };

    // ─── FPS Counter ──────────────────────────────────────────
    let frameCount = 0;
    let lastFpsUpdate = performance.now();
    let currentFps = 60;

    // ─── Main Render Loop ─────────────────────────────────────
    let noteTimer = 0;

    function render() {
        if (!state.running) return;
        requestAnimationFrame(render);
        state.time++;

        // FPS
        frameCount++;
        const now = performance.now();
        if (now - lastFpsUpdate >= 1000) {
            currentFps = frameCount;
            frameCount = 0;
            lastFpsUpdate = now;
            document.getElementById('fpsCounter').textContent = currentFps;
        }

        // Clear with fade effect
        ctx.fillStyle = 'rgba(0, 0, 8, 0.12)';
        ctx.fillRect(0, 0, W, H);

        // Background layers
        drawStars();
        drawNebulaBackground();
        drawGenesisCore();
        spawnShootingStar();
        updateShootingStars();

        // Mode effects
        drawBlackhole();
        drawMouseAura();

        // Emit particles
        emitters[state.mode]();

        // Update & draw particles
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update();
            particles[i].draw();
            if (particles[i].isDead()) particles.splice(i, 1);
        }

        // Connections (only galaxy & aurora)
        if (state.mode === 'galaxy' || state.mode === 'aurora') drawConnections();

        // Effects
        updateShockwaves();
        updateWarpPulse();

        // Mouse hold -> black hole gravity intensifies
        if (state.mouse.down) {
            state.mouse.holdTime++;
            if (state.mouse.holdTime > 30) {
                // Gravitational pull intensifies with hold
                const holdPower = Math.min(state.mouse.holdTime / 60, 3);
                for (const p of particles) {
                    const dx = state.mouse.x - p.x;
                    const dy = state.mouse.y - p.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 5 && dist < 500) {
                        p.vx += (dx / dist) * holdPower * 0.3;
                        p.vy += (dy / dist) * holdPower * 0.3;
                    }
                }
                // Visual indicator
                const holdR = 20 + holdPower * 15;
                ctx.beginPath();
                ctx.arc(state.mouse.x, state.mouse.y, holdR, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(139, 92, 246, ${0.3 + holdPower * 0.1})`;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }

        // Update stats
        document.getElementById('particleCount').textContent = particles.length;
        document.getElementById('energyLevel').textContent = state.mode === 'blackhole' ? '∞' : Math.round(100 - (particles.length / MAX_PARTICLES) * 100) + '%';

        // Ambient notes
        noteTimer++;
        if (noteTimer > 90 + Math.random() * 120) {
            noteTimer = 0;
            if (state.audioEnabled) cosmicAudio.playNote();
        }
    }

    // ─── Input Handlers ───────────────────────────────────────
    canvas.addEventListener('mousemove', (e) => {
        state.mouse.px = state.mouse.x;
        state.mouse.py = state.mouse.y;
        state.mouse.x = e.clientX;
        state.mouse.y = e.clientY;
    });

    canvas.addEventListener('mousedown', (e) => {
        state.mouse.down = true;
        state.mouse.holdTime = 0;
    });

    canvas.addEventListener('mouseup', (e) => {
        if (state.mouse.holdTime < 20) {
            supernova(e.clientX, e.clientY);
        }
        state.mouse.down = false;
        state.mouse.holdTime = 0;
    });

    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        state.mouse.x = t.clientX;
        state.mouse.y = t.clientY;
        state.mouse.down = true;
        state.mouse.holdTime = 0;
    });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        state.mouse.px = state.mouse.x;
        state.mouse.py = state.mouse.y;
        state.mouse.x = t.clientX;
        state.mouse.y = t.clientY;
    });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        if (state.mouse.holdTime < 20) {
            supernova(state.mouse.x, state.mouse.y);
        }
        state.mouse.down = false;
        state.mouse.holdTime = 0;
    });

    document.addEventListener('keydown', (e) => {
        if (!state.running) return;
        switch (e.key) {
            case '1': case '2': case '3': case '4': case '5':
                const modes = ['galaxy', 'nebula', 'blackhole', 'aurora', 'genesis'];
                switchMode(modes[parseInt(e.key) - 1]);
                break;
            case ' ':
                e.preventDefault();
                triggerWarp();
                break;
            case 'm': case 'M':
                toggleAudio();
                break;
        }
    });

    // ─── Mode Switching ───────────────────────────────────────
    function switchMode(mode) {
        state.mode = mode;
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
        if (state.audioEnabled) cosmicAudio.updateMood();
    }

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    // ─── Audio Toggle ─────────────────────────────────────────
    function toggleAudio() {
        state.audioEnabled = !state.audioEnabled;
        const toggle = document.getElementById('audioToggle');
        const icon = toggle.querySelector('.audio-icon');
        if (state.audioEnabled) {
            if (!cosmicAudio.ctx) {
                cosmicAudio.init().then(() => {
                    cosmicAudio.start();
                    cosmicAudio.updateMood();
                });
            } else {
                cosmicAudio.start();
            }
            toggle.classList.remove('muted');
            icon.textContent = '🔊';
        } else {
            cosmicAudio.stop();
            toggle.classList.add('muted');
            icon.textContent = '🔇';
        }
    }

    document.getElementById('audioToggle').addEventListener('click', toggleAudio);

    // ─── Utility ──────────────────────────────────────────────
    function hexToRGBA(hex, alpha) {
        if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
            return hex.replace(/[\d.]+\)$/, alpha + ')');
        }
        let r = 0, g = 0, b = 0;
        if (hex.length === 4) {
            r = parseInt(hex[1] + hex[1], 16);
            g = parseInt(hex[2] + hex[2], 16);
            b = parseInt(hex[3] + hex[3], 16);
        } else if (hex.length === 7) {
            r = parseInt(hex.slice(1, 3), 16);
            g = parseInt(hex.slice(3, 5), 16);
            b = parseInt(hex.slice(5, 7), 16);
        }
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    // ─── Loading & Init ───────────────────────────────────────
    const loadingProgress = document.getElementById('loadingProgress');
    let loadPercent = 0;

    function simulateLoading() {
        loadPercent += Math.random() * 15 + 5;
        if (loadPercent > 100) loadPercent = 100;
        loadingProgress.style.width = loadPercent + '%';

        if (loadPercent < 100) {
            setTimeout(simulateLoading, 200 + Math.random() * 300);
        } else {
            setTimeout(() => {
                document.getElementById('loadingScreen').classList.add('fade-out');
                setTimeout(() => {
                    document.getElementById('welcomeModal').classList.remove('hidden');
                }, 800);
            }, 500);
        }
    }
    simulateLoading();

    document.getElementById('enterBtn').addEventListener('click', () => {
        document.getElementById('welcomeModal').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        state.running = true;
        render();

        // Initial particle burst
        setTimeout(() => supernova(W / 2, H / 2), 300);
    });

})();
