/**
 * 智境官网 - 高科技风格交互脚本
 */

// 粒子背景系统
class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.connections = [];
        this.mouse = { x: null, y: null, radius: 150 };
        this.particleCount = 100; // Optimization requirement: maintain count but optimize render

        // Optimization: Throttled resize
        this.resizePending = false;
        this.resize = () => {
            if (this.resizePending) return;
            this.resizePending = true;
            requestAnimationFrame(() => {
                this.canvas.width = window.innerWidth;
                this.canvas.height = window.innerHeight;
                this.resizePending = false;
            });
        };

        this.resize();
        this.init();

        // Optimization: Bind animate once
        this.animateBound = this.animate.bind(this);
        this.animate();

        window.addEventListener('resize', this.resize);
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
    }

    init() {
        this.particles = [];
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.8,
                vy: (Math.random() - 0.5) * 0.8,
                size: Math.random() * 2 + 0.5,
                opacity: Math.random() * 0.5 + 0.2,
                pulse: Math.random() * Math.PI * 2
            });
        }
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Optimization: Pre-calculate constants
        const width = this.canvas.width;
        const height = this.canvas.height;
        const mouseRadiusSq = this.mouse.radius * this.mouse.radius;
        const connectDistSq = 120 * 120;

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];

            // 更新位置
            p.x += p.vx;
            p.y += p.vy;
            p.pulse += 0.02;

            // 边界检测
            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;

            // 鼠标交互 - Optimization: Squared distance check
            if (this.mouse.x != null && this.mouse.y != null) {
                const dx = p.x - this.mouse.x;
                const dy = p.y - this.mouse.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < mouseRadiusSq) {
                    const dist = Math.sqrt(distSq);
                    const force = (this.mouse.radius - dist) / this.mouse.radius;
                    p.x += dx * force * 0.02;
                    p.y += dy * force * 0.02;
                }
            }

            // 绘制粒子
            const pulseOpacity = p.opacity * (0.7 + 0.3 * Math.sin(p.pulse));
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(0, 240, 255, ${pulseOpacity})`;
            this.ctx.fill();

            // 绘制连线 - Optimization: Plain for loop instead of forEach/slice
            for (let j = i + 1; j < this.particles.length; j++) {
                const p2 = this.particles[j];
                const dx = p.x - p2.x;
                const dy = p.y - p2.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < connectDistSq) {
                    const dist = Math.sqrt(distSq); // Only sqrt if drawing
                    this.ctx.beginPath();
                    this.ctx.moveTo(p.x, p.y);
                    this.ctx.lineTo(p2.x, p2.y);
                    this.ctx.strokeStyle = `rgba(0, 240, 255, ${0.15 * (1 - dist / 120)})`;
                    this.ctx.lineWidth = 0.5;
                    this.ctx.stroke();
                }
            }
        }

        requestAnimationFrame(this.animateBound);
    }
}

// 数字动画
function animateNumbers() {
    const stats = document.querySelectorAll('.stat-value[data-count]');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.count);
                const duration = 2000;
                const start = performance.now();

                function update(currentTime) {
                    const elapsed = currentTime - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const easeOut = 1 - Math.pow(1 - progress, 4);
                    const current = Math.floor(target * easeOut);

                    el.textContent = current;

                    if (progress < 1) {
                        requestAnimationFrame(update);
                    }
                }

                requestAnimationFrame(update);
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    stats.forEach(stat => observer.observe(stat));
}

// 滚动动画
function initScrollAnimations() {
    const elements = document.querySelectorAll(
        '.challenge-card, .capability-card, .product-card, .case-card, .hw-card'
    );

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }, index * 80);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    elements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(40px)';
        el.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        observer.observe(el);
    });
}

// 导航栏效果
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                if (window.pageYOffset > 50) {
                    navbar.style.background = 'rgba(10, 14, 23, 0.95)';
                    navbar.style.boxShadow = '0 5px 30px rgba(0, 0, 0, 0.3)';
                } else {
                    navbar.style.background = 'rgba(10, 14, 23, 0.85)';
                    navbar.style.boxShadow = 'none';
                }
                ticking = false;
            });
            ticking = true;
        }
    });
}

// 移动端菜单
function initMobileMenu() {
    const menuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            menuBtn.classList.toggle('active');
        });
    }
}

// 光标跟随效果
function initCursorEffect() {
    const cursor = document.createElement('div');
    cursor.className = 'cursor-glow';
    cursor.style.cssText = `
        position: fixed;
        width: 300px;
        height: 300px;
        background: radial-gradient(circle, rgba(0, 240, 255, 0.08) 0%, transparent 70%);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9998;
        transform: translate(-50%, -50%);
        transition: opacity 0.3s ease;
    `;
    document.body.appendChild(cursor);

    let cursorX = 0, cursorY = 0;
    let targetX = 0, targetY = 0;

    document.addEventListener('mousemove', (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
    });

    function updateCursor() {
        cursorX += (targetX - cursorX) * 0.1;
        cursorY += (targetY - cursorY) * 0.1;
        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
        requestAnimationFrame(updateCursor);
    }

    updateCursor();
}

// 打字机效果
function initTypingEffect() {
    const texts = document.querySelectorAll('.typing-text');

    texts.forEach((text, index) => {
        const content = text.textContent;
        text.textContent = '';
        text.style.opacity = '1';

        setTimeout(() => {
            let i = 0;
            const interval = setInterval(() => {
                text.textContent += content[i];
                i++;
                if (i >= content.length) {
                    clearInterval(interval);
                }
            }, 30);
        }, 1000 + index * 500);
    });
}

// 视差滚动
function initParallax() {
    const heroGlow = document.querySelector('.hero-glow');
    const heroGrid = document.querySelector('.hero-grid');

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrollY = window.pageYOffset;

                if (heroGlow) {
                    heroGlow.style.transform = `translate(${scrollY * 0.1}px, ${scrollY * 0.2}px)`;
                }

                if (heroGrid) {
                    heroGrid.style.opacity = Math.max(0, 1 - scrollY / 500);
                }
                ticking = false;
            });
            ticking = true;
        }
    });
}

// Section标题动画
function initSectionAnimations() {
    const headers = document.querySelectorAll('.section-header');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    headers.forEach(header => {
        header.style.opacity = '0';
        header.style.transform = 'translateY(30px)';
        header.style.transition = 'all 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
        observer.observe(header);
    });

    // 添加visible样式
    const style = document.createElement('style');
    style.textContent = `
        .section-header.visible {
            opacity: 1 !important;
            transform: translateY(0) !important;
        }
    `;
    document.head.appendChild(style);
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {


    // 初始化各模块
    initNavbar();
    initMobileMenu();
    initScrollAnimations();
    animateNumbers();
    initCursorEffect();
    initParallax();
    initSectionAnimations();


    // 延迟加载打字效果
    setTimeout(initTypingEffect, 500);

    // Full Page Scroll Logic
    class FullPageScroll {
        constructor() {
            this.sections = document.querySelectorAll('section, footer');
            this.currentSectionIndex = 0;
            this.isScrolling = false;
            this.scrollTimeout = null;
            this.touchStartY = 0;

            this.init();
        }

        init() {
            // Initial scroll to top
            window.scrollTo(0, 0);

            // Wheel event
            window.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });

            // Touch events for mobile
            window.addEventListener('touchstart', (e) => this.touchStartY = e.touches[0].clientY, { passive: false });
            window.addEventListener('touchmove', (e) => this.handleTouch(e), { passive: false });

            // Keyboard events
            window.addEventListener('keydown', (e) => this.handleKey(e));
        }

        handleWheel(e) {
            e.preventDefault(); // Prevent default scroll
            if (this.isScrolling) return;

            const direction = e.deltaY > 0 ? 1 : -1;
            this.scrollToSection(this.currentSectionIndex + direction);
        }

        handleTouch(e) {
            e.preventDefault();
            if (this.isScrolling) return;

            const touchEndY = e.touches[0].clientY;
            const diff = this.touchStartY - touchEndY;

            if (Math.abs(diff) > 50) { // Threshold
                const direction = diff > 0 ? 1 : -1;
                this.scrollToSection(this.currentSectionIndex + direction);
            }
        }

        handleKey(e) {
            if (this.isScrolling) return;

            if (e.key === 'ArrowDown' || e.key === 'PageDown') {
                e.preventDefault();
                this.scrollToSection(this.currentSectionIndex + 1);
            } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
                e.preventDefault();
                this.scrollToSection(this.currentSectionIndex - 1);
            }
        }

        scrollToSection(index) {
            if (index < 0 || index >= this.sections.length) return;

            this.isScrolling = true;
            this.currentSectionIndex = index;

            const targetTop = this.sections[index].offsetTop;

            window.scrollTo({
                top: targetTop,
                behavior: 'smooth'
            });

            // Reset scrolling flag after animation
            // Adjust timeout based on CSS scroll-behavior duration or estimate
            clearTimeout(this.scrollTimeout);
            this.scrollTimeout = setTimeout(() => {
                this.isScrolling = false;
            }, 1000); // 1s buffer for smooth scroll
        }
    }

    // Initialize Full Page Scroll
    new FullPageScroll();

    console.log('智境官网已加载完成 - 高科技版');
});

// Capability Tab Switching (Global for onClick)
function switchTab(card, tabId) {
    // Remove active class from all cards
    document.querySelectorAll('.capability-card').forEach(c => c.classList.remove('active'));

    // Add active class to clicked card
    card.classList.add('active');

    // Hide all detail contents
    document.querySelectorAll('.detail-content').forEach(content => content.classList.remove('active'));

    // Show selected detail content
    const selectedContent = document.getElementById('tab-' + tabId);
    if (selectedContent) {
        selectedContent.classList.add('active');
    }
}
// 暴露切换Tab函数到全局
window.switchTab = switchTab;

// 硬件切换功能
function switchHardware(element, type) {
    // 1. Remove active class from all hardware cards
    const cards = document.querySelectorAll('.hw-card');
    cards.forEach(card => card.classList.remove('active'));

    // 2. Add active class to clicked card
    element.classList.add('active');

    // 3. Hide all detail contents
    const contents = document.querySelectorAll('.hw-detail-content');
    contents.forEach(content => content.classList.remove('active'));

    // 4. Show selected detail content
    const selectedContent = document.getElementById('hw-' + type);
    if (selectedContent) {
        selectedContent.classList.add('active');
    }
}

// 暴露硬件切换函数到全局
window.switchHardware = switchHardware;
