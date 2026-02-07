import { Renderer, Triangle, Program, Mesh } from 'https://unpkg.com/ogl@0.0.76/src/index.mjs';

export class Prism {
    constructor(container, options = {}) {
        console.log('Prism: Initializing...');
        this.container = container;
        this.options = {
            height: 3.5,
            baseWidth: 5.5,
            animationType: 'rotate',
            glow: 1,
            offset: { x: 0, y: 0 },
            noise: 0.5,
            transparent: true,
            scale: 3.6,
            hueShift: 0,
            colorFrequency: 1,
            hoverStrength: 2,
            inertia: 0.05,
            bloom: 1,
            suspendWhenOffscreen: false,
            timeScale: 0.5,
            ...options
        };

        try {
            this.init();
            console.log('Prism: Initialization successful');
        } catch (e) {
            console.error('Prism: Initialization failed', e);
        }
    }

    init() {
        const {
            height, baseWidth, transparent, scale, glow, noise, offset,
            hueShift, colorFrequency, bloom, timeScale, hoverStrength, inertia
        } = this.options;

        const H = Math.max(0.001, height);
        const BW = Math.max(0.001, baseWidth);
        const BASE_HALF = BW * 0.5;
        const GLOW = Math.max(0.0, glow);
        const NOISE = Math.max(0.0, noise);
        const offX = offset?.x ?? 0;
        const offY = offset?.y ?? 0;
        const SAT = transparent ? 1.5 : 1;
        const SCALE = Math.max(0.001, scale);
        const HUE = hueShift || 0;
        const CFREQ = Math.max(0.0, colorFrequency || 1);
        const BLOOM = Math.max(0.0, bloom || 1);
        const RSX = 1;
        const RSY = 1;
        const RSZ = 1;
        const TS = Math.max(0, timeScale || 1);
        const HOVSTR = Math.max(0, hoverStrength || 1);
        const INERT = Math.max(0, Math.min(1, inertia || 0.12));

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        this.renderer = new Renderer({
            dpr,
            alpha: transparent,
            antialias: false
        });

        this.gl = this.renderer.gl;
        this.gl.disable(this.gl.DEPTH_TEST);
        this.gl.disable(this.gl.CULL_FACE);
        this.gl.disable(this.gl.BLEND);

        Object.assign(this.gl.canvas.style, {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            display: 'block'
        });

        this.container.appendChild(this.gl.canvas);

        const vertex = /* glsl */ `
            attribute vec2 position;
            void main() {
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `;

        const fragment = /* glsl */ `
            precision highp float;

            uniform vec2  iResolution;
            uniform float iTime;

            uniform float uHeight;
            uniform float uBaseHalf;
            uniform mat3  uRot;
            uniform int   uUseBaseWobble;
            uniform float uGlow;
            uniform vec2  uOffsetPx;
            uniform float uNoise;
            uniform float uSaturation;
            uniform float uScale;
            uniform float uHueShift;
            uniform float uColorFreq;
            uniform float uBloom;
            uniform float uCenterShift;
            uniform float uInvBaseHalf;
            uniform float uInvHeight;
            uniform float uMinAxis;
            uniform float uPxScale;
            uniform float uTimeScale;

            vec4 tanh4(vec4 x){
                vec4 e2x = exp(2.0*x);
                return (e2x - 1.0) / (e2x + 1.0);
            }

            float rand(vec2 co){
                return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453123);
            }

            float sdOctaAnisoInv(vec3 p){
                vec3 q = vec3(abs(p.x) * uInvBaseHalf, abs(p.y) * uInvHeight, abs(p.z) * uInvBaseHalf);
                float m = q.x + q.y + q.z - 1.0;
                return m * uMinAxis * 0.5773502691896258;
            }

            float sdPyramidUpInv(vec3 p){
                float oct = sdOctaAnisoInv(p);
                float halfSpace = -p.y;
                return max(oct, halfSpace);
            }

            mat3 hueRotation(float a){
                float c = cos(a), s = sin(a);
                mat3 W = mat3(
                    0.299, 0.587, 0.114,
                    0.299, 0.587, 0.114,
                    0.299, 0.587, 0.114
                );
                mat3 U = mat3(
                     0.701, -0.587, -0.114,
                    -0.299,  0.413, -0.114,
                    -0.300, -0.588,  0.886
                );
                mat3 V = mat3(
                     0.168, -0.331,  0.500,
                     0.328,  0.035, -0.500,
                     -0.497,  0.296,  0.201
                );
                return W + U * c + V * s;
            }

            void main(){
                vec2 f = (gl_FragCoord.xy - 0.5 * iResolution.xy - uOffsetPx) * uPxScale;

                float z = 5.0;
                float d = 0.0;

                vec3 p;
                vec4 o = vec4(0.0);

                float centerShift = uCenterShift;
                float cf = uColorFreq;

                mat2 wob = mat2(1.0);
                if (uUseBaseWobble == 1) {
                    float t = iTime * uTimeScale;
                    float c0 = cos(t + 0.0);
                    float c1 = cos(t + 33.0);
                    float c2 = cos(t + 11.0);
                    wob = mat2(c0, c1, c2, c0);
                }

                // Optimization: Reduced steps from 100 to 60 for better performance
                const int STEPS = 60;
                for (int i = 0; i < STEPS; i++) {
                    p = vec3(f, z);
                    p.xz = p.xz * wob;
                    p = uRot * p;
                    vec3 q = p;
                    q.y += centerShift;
                    d = 0.1 + 0.2 * abs(sdPyramidUpInv(q));
                    z -= d;
                    o += (sin((p.y + z) * cf + vec4(0.0, 1.0, 2.0, 3.0)) + 1.0) / d;
                }

                o = tanh4(o * o * (uGlow * uBloom) / 1e5);

                vec3 col = o.rgb;
                float n = rand(gl_FragCoord.xy + vec2(iTime));
                col += (n - 0.5) * uNoise;
                col = clamp(col, 0.0, 1.0);

                float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
                col = clamp(mix(vec3(L), col, uSaturation), 0.0, 1.0);

                if(abs(uHueShift) > 0.0001){
                    col = clamp(hueRotation(uHueShift) * col, 0.0, 1.0);
                }

                gl_FragColor = vec4(col, o.a);
            }
        `;

        const geometry = new Triangle(this.gl);
        this.iResBuf = new Float32Array(2);
        this.offsetPxBuf = new Float32Array(2);

        this.program = new Program(this.gl, {
            vertex,
            fragment,
            uniforms: {
                iResolution: { value: this.iResBuf },
                iTime: { value: 0 },
                uHeight: { value: H },
                uBaseHalf: { value: BASE_HALF },
                uUseBaseWobble: { value: 1 },
                uRot: { value: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]) },
                uGlow: { value: GLOW },
                uOffsetPx: { value: this.offsetPxBuf },
                uNoise: { value: NOISE },
                uSaturation: { value: SAT },
                uScale: { value: SCALE },
                uHueShift: { value: HUE },
                uColorFreq: { value: CFREQ },
                uBloom: { value: BLOOM },
                uCenterShift: { value: H * 0.25 },
                uInvBaseHalf: { value: 1 / BASE_HALF },
                uInvHeight: { value: 1 / H },
                uMinAxis: { value: Math.min(BASE_HALF, H) },
                uPxScale: { value: 1 / ((this.gl.drawingBufferHeight || 1) * 0.1 * SCALE) },
                uTimeScale: { value: TS }
            }
        });

        this.mesh = new Mesh(this.gl, { geometry, program: this.program });

        // Optimization: Throttled resize
        this.resizePending = false;
        this.resize = () => {
            if (this.resizePending) return;
            this.resizePending = true;
            requestAnimationFrame(() => {
                const w = this.container.clientWidth || 1;
                const h = this.container.clientHeight || 1;
                // Only log if dimensions actually changed significantly to reduce spam
                if (Math.abs(this.renderer.width - w) > 1 || Math.abs(this.renderer.height - h) > 1) {
                    // console.log(`Prism: Resizing to ${w}x${h}`);
                    this.renderer.setSize(w, h);
                    this.iResBuf[0] = this.gl.drawingBufferWidth;
                    this.iResBuf[1] = this.gl.drawingBufferHeight;
                    this.offsetPxBuf[0] = offX * dpr;
                    this.offsetPxBuf[1] = offY * dpr;
                    this.program.uniforms.uPxScale.value = 1 / ((this.gl.drawingBufferHeight || 1) * 0.1 * SCALE);
                }
                this.resizePending = false;
            });
        };

        this.ro = new ResizeObserver((entries) => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                if (width > 0 && height > 0) {
                    this.resize();
                }
            }
        });
        this.ro.observe(this.container);

        // Force a resize after a short delay
        setTimeout(() => this.resize(), 100);
        this.resize();

        // Rotation logic
        this.rotBuf = new Float32Array(9);
        this.yaw = 0;
        this.pitch = 0;
        this.roll = 0;
        this.targetYaw = 0;
        this.targetPitch = 0;
        this.pointer = { x: 0, y: 0, inside: true };

        // Interaction event handlers
        this.onMove = (e) => {
            // Optimization: Cache window dimensions
            const ww = window.innerWidth;
            const wh = window.innerHeight;
            const cx = ww * 0.5;
            const cy = wh * 0.5;
            const nx = (e.clientX - cx) / (ww * 0.5);
            const ny = (e.clientY - cy) / (wh * 0.5);
            this.pointer.x = Math.max(-1, Math.min(1, nx));
            this.pointer.y = Math.max(-1, Math.min(1, ny));
            this.pointer.inside = true;
        };

        this.onLeave = () => { this.pointer.inside = false; };
        this.onBlur = () => { this.pointer.inside = false; };

        const { animationType } = this.options;
        if (animationType === 'hover') {
            window.addEventListener('pointermove', this.onMove, { passive: true });
            window.addEventListener('mouseleave', this.onLeave);
            window.addEventListener('blur', this.onBlur);
            this.program.uniforms.uUseBaseWobble.value = 0;
        } else if (animationType === '3drotate') {
            this.program.uniforms.uUseBaseWobble.value = 0;
        } else {
            this.program.uniforms.uUseBaseWobble.value = 1;
        }

        // Animation loop
        this.t0 = performance.now();
        this.raf = 0;
        // Optimization: Bind render once
        this.renderBound = this.render.bind(this);

        // Random values for 3drotate
        this.wX = (0.3 + Math.random() * 0.6) * RSX;
        this.wY = (0.2 + Math.random() * 0.7) * RSY;
        this.wZ = (0.1 + Math.random() * 0.5) * RSZ;
        this.phX = Math.random() * Math.PI * 2;
        this.phZ = Math.random() * Math.PI * 2;

        // Visibility control
        this.isVisible = true;
        this.intersectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                this.isVisible = entry.isIntersecting;
                if (this.isVisible) {
                    this.startRAF();
                } else if (this.options.suspendWhenOffscreen) {
                    this.stopRAF();
                }
            });
        });
        this.intersectionObserver.observe(this.container);

        this.startRAF();
    }

    setMat3FromEuler(yawY, pitchX, rollZ, out) {
        const cy = Math.cos(yawY), sy = Math.sin(yawY);
        const cx = Math.cos(pitchX), sx = Math.sin(pitchX);
        const cz = Math.cos(rollZ), sz = Math.sin(rollZ);

        const r00 = cy * cz + sy * sx * sz;
        const r01 = -cy * sz + sy * sx * cz;
        const r02 = sy * cx;

        const r10 = cx * sz;
        const r11 = cx * cz;
        const r12 = -sx;

        const r20 = -sy * cz + cy * sx * sz;
        const r21 = sy * sz + cy * sx * cz;
        const r22 = cy * cx;

        out[0] = r00; out[1] = r10; out[2] = r20;
        out[3] = r01; out[4] = r11; out[5] = r21;
        out[6] = r02; out[7] = r12; out[8] = r22;
        return out;
    }

    lerp(a, b, t) {
        return a + (b - a) * t;
    }

    render(t) {
        if (!this.isVisible && this.options.suspendWhenOffscreen) return;

        const time = (t - this.t0) * 0.001;
        this.program.uniforms.iTime.value = time;

        const { animationType, hoverStrength, inertia, timeScale } = this.options;
        const HOVSTR = Math.max(0, hoverStrength || 1);
        const INERT = Math.max(0, Math.min(1, inertia || 0.12));
        const TS = Math.max(0, timeScale || 1);

        if (animationType === 'hover') {
            const maxPitch = 0.6 * HOVSTR;
            const maxYaw = 0.6 * HOVSTR;
            this.targetYaw = (this.pointer.inside ? -this.pointer.x : 0) * maxYaw;
            this.targetPitch = (this.pointer.inside ? this.pointer.y : 0) * maxPitch;

            this.yaw = this.lerp(this.yaw, this.targetYaw, INERT);
            this.pitch = this.lerp(this.pitch, this.targetPitch, INERT);
            this.roll = this.lerp(this.roll, 0, 0.1);

            this.program.uniforms.uRot.value = this.setMat3FromEuler(this.yaw, this.pitch, this.roll, this.rotBuf);
        } else if (animationType === '3drotate') {
            const tScaled = time * TS;
            this.yaw = tScaled * this.wY;
            this.pitch = Math.sin(tScaled * this.wX + this.phX) * 0.6;
            this.roll = Math.sin(tScaled * this.wZ + this.phZ) * 0.5;
            this.program.uniforms.uRot.value = this.setMat3FromEuler(this.yaw, this.pitch, this.roll, this.rotBuf);
        } else {
            // rotate default (handled by uUseBaseWobble in shader mostly, but we can reset rot)
            this.rotBuf.fill(0);
            this.rotBuf[0] = 1; this.rotBuf[4] = 1; this.rotBuf[8] = 1;
            this.program.uniforms.uRot.value = this.rotBuf;
        }

        this.renderer.render({ scene: this.mesh });
        this.raf = requestAnimationFrame(this.renderBound);
    }

    startRAF() {
        if (this.raf) return;
        this.raf = requestAnimationFrame(this.renderBound);
    }

    stopRAF() {
        if (!this.raf) return;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
    }

    destroy() {
        this.stopRAF();
        if (this.ro) this.ro.disconnect();
        if (this.intersectionObserver) this.intersectionObserver.disconnect();
        window.removeEventListener('pointermove', this.onMove);
        window.removeEventListener('mouseleave', this.onLeave);
        window.removeEventListener('blur', this.onBlur);
        if (this.gl.canvas.parentNode) {
            this.gl.canvas.parentNode.removeChild(this.gl.canvas);
        }
    }
}
