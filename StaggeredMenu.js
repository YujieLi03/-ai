import gsap from 'https://esm.sh/gsap';

export class StaggeredMenu {
    constructor(container, options = {}) {
        this.container = container;
        this.options = {
            position: 'right',
            colors: ['#B19EEF', '#5227FF'],
            items: [],
            socialItems: [],
            displaySocials: true,
            displayItemNumbering: true,
            logoUrl: '', // Default will be handled in logic
            menuButtonColor: '#fff',
            openMenuButtonColor: '#fff',
            accentColor: '#5227FF',
            changeMenuColorOnOpen: true,
            isFixed: false,
            closeOnClickAway: true,
            onMenuOpen: null,
            onMenuClose: null,
            ...options
        };

        this.state = {
            open: false,
            textLines: ['导航', '关闭']
        };

        this.refs = {};

        this.render();
        this.initRefs();
        this.initAnimations();
        this.bindEvents();
    }

    render() {
        const { position, colors, items, socialItems, displaySocials, displayItemNumbering, logoUrl, accentColor, isFixed, menuButtonColor } = this.options;
        const { textLines } = this.state;

        // Pre-layers logic
        const rawColors = colors && colors.length ? colors.slice(0, 4) : ['#1e1e22', '#35353c'];
        let preLayersColors = [...rawColors];
        if (preLayersColors.length >= 3) {
            const mid = Math.floor(preLayersColors.length / 2);
            preLayersColors.splice(mid, 1);
        }

        const preLayersHTML = preLayersColors.map((c) =>
            `<div class="sm-prelayer" style="background: ${c}"></div>`
        ).join('');

        const logoSrc = logoUrl || 'https://assets.codepen.io/16327/logo-dummy-white.svg'; // Using a placeholder since the React one was local

        const itemsHTML = items && items.length ? items.map((it, idx) => {
            const currentPath = window.location.pathname.split('/').pop() || 'index.html';
            const isActive = it.link === currentPath;
            const activeClass = isActive ? ' active' : '';

            return `
            <li class="sm-panel-itemWrap">
                <a class="sm-panel-item${activeClass}" href="${it.link}" aria-label="${it.ariaLabel || ''}" data-index="${idx + 1}">
                    <span class="sm-panel-itemLabel">${it.label}</span>
                </a>
            </li>
        `}).join('') : `
            <li class="sm-panel-itemWrap" aria-hidden="true">
                <span class="sm-panel-item">
                    <span class="sm-panel-itemLabel">No items</span>
                </span>
            </li>
        `;

        // REPLACEMENT: Image instead of Socials
        const imageHTML = `
            <div class="sm-menu-image-container">
                <img src="./image.png" class="sm-menu-image" alt="Menu Image" />
            </div>
        `;

        const textLinesHTML = textLines.map(l => `<span class="sm-toggle-line">${l}</span>`).join('');

        this.container.innerHTML = `
            <div 
                class="staggered-menu-wrapper ${isFixed ? 'fixed-wrapper' : ''}" 
                style="${accentColor ? `--sm-accent: ${accentColor};` : ''}"
                data-position="${position}"
            >
                <div class="sm-prelayers" aria-hidden="true">
                    ${preLayersHTML}
                </div>
                <header class="staggered-menu-header" aria-label="Main navigation header">
                    <div class="sm-logo" aria-label="Logo">
                         <div class="logo-icon">
                            <div class="logo-hex"></div>
                            <span class="logo-text" style="color: white; font-size: 1.5rem; font-weight: 700; font-family: 'Rajdhani', sans-serif; letter-spacing: 1px;">智境 | AI驱动城市智慧治理</span>
                        </div>
                    </div>
                    <button 
                        class="sm-toggle" 
                        aria-label="Open menu" 
                        aria-expanded="false" 
                        aria-controls="staggered-menu-panel"
                        type="button"
                        style="color: ${menuButtonColor}"
                    >
                        <span class="sm-toggle-textWrap" aria-hidden="true">
                            <span class="sm-toggle-textInner">
                                ${textLinesHTML}
                            </span>
                        </span>
                        <span class="sm-icon" aria-hidden="true">
                            <span class="sm-icon-line"></span>
                            <span class="sm-icon-line sm-icon-line-v"></span>
                        </span>
                    </button>
                </header>

                <aside id="staggered-menu-panel" class="staggered-menu-panel" aria-hidden="true">
                    <div class="sm-panel-inner">
                        <ul class="sm-panel-list" role="list" ${displayItemNumbering ? 'data-numbering="true"' : ''}>
                            ${itemsHTML}
                        </ul>
                        ${imageHTML}
                    </div>
                </aside>
            </div>
        `;
    }

    initRefs() {
        this.refs.wrapper = this.container.querySelector('.staggered-menu-wrapper');
        this.refs.panel = this.container.querySelector('.staggered-menu-panel');
        this.refs.toggleBtn = this.container.querySelector('.sm-toggle');
        this.refs.textInner = this.container.querySelector('.sm-toggle-textInner');
        this.refs.icon = this.container.querySelector('.sm-icon');
        this.refs.plusH = this.container.querySelector('.sm-icon-line');
        this.refs.plusV = this.container.querySelector('.sm-icon-line-v');
        this.refs.preLayers = Array.from(this.container.querySelectorAll('.sm-prelayer'));

        // Items for animation
        this.refs.itemEls = Array.from(this.container.querySelectorAll('.sm-panel-itemLabel'));
        this.refs.numberEls = Array.from(this.container.querySelectorAll('.sm-panel-list[data-numbering] .sm-panel-item'));

        // REPLACEMENT: Image ref
        this.refs.menuImage = this.container.querySelector('.sm-menu-image-container');
    }

    initAnimations() {
        const { position, menuButtonColor } = this.options;
        const offscreen = position === 'left' ? -100 : 100;

        // Initial set
        gsap.set([this.refs.panel, ...this.refs.preLayers], { xPercent: offscreen });
        gsap.set(this.refs.plusH, { transformOrigin: '50% 50%', rotate: 0 });
        gsap.set(this.refs.plusV, { transformOrigin: '50% 50%', rotate: 90 });
        gsap.set(this.refs.icon, { rotate: 0, transformOrigin: '50% 50%' });
        gsap.set(this.refs.textInner, { yPercent: 0 });
    }

    buildOpenTimeline() {
        const { panel, preLayers, itemEls, numberEls, menuImage } = this.refs;

        if (this.openTl) this.openTl.kill();
        if (this.closeTween) this.closeTween.kill();

        const layerStates = preLayers.map(el => ({ el, start: Number(gsap.getProperty(el, 'xPercent')) }));
        const panelStart = Number(gsap.getProperty(panel, 'xPercent'));

        if (itemEls.length) gsap.set(itemEls, { yPercent: 140, rotate: 10 });
        if (numberEls.length) gsap.set(numberEls, { '--sm-num-opacity': 0 });
        if (menuImage) gsap.set(menuImage, { opacity: 0, y: 30 }); // Initial state for image

        const tl = gsap.timeline({ paused: true });

        layerStates.forEach((ls, i) => {
            tl.fromTo(ls.el, { xPercent: ls.start }, { xPercent: 0, duration: 0.5, ease: 'power4.out' }, i * 0.07);
        });

        const lastTime = layerStates.length ? (layerStates.length - 1) * 0.07 : 0;
        const panelInsertTime = lastTime + (layerStates.length ? 0.08 : 0);
        const panelDuration = 0.65;

        tl.fromTo(
            panel,
            { xPercent: panelStart },
            { xPercent: 0, duration: panelDuration, ease: 'power4.out' },
            panelInsertTime
        );

        if (itemEls.length) {
            const itemsStartRatio = 0.15;
            const itemsStart = panelInsertTime + panelDuration * itemsStartRatio;
            tl.to(
                itemEls,
                {
                    yPercent: 0,
                    rotate: 0,
                    duration: 1,
                    ease: 'power4.out',
                    stagger: { each: 0.1, from: 'start' }
                },
                itemsStart
            );

            if (numberEls.length) {
                tl.to(
                    numberEls,
                    {
                        duration: 0.6,
                        ease: 'power2.out',
                        '--sm-num-opacity': 1,
                        stagger: { each: 0.08, from: 'start' }
                    },
                    itemsStart + 0.1
                );
            }
        }

        // REPLACEMENT: Image animation
        if (menuImage) {
            const imageStart = panelInsertTime + panelDuration * 0.4;
            tl.to(menuImage, {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: 'power3.out'
            }, imageStart);
        }

        this.openTl = tl;
        return tl;
    }

    playOpen() {
        if (this.busy) return;
        this.busy = true;
        const tl = this.buildOpenTimeline();
        if (tl) {
            tl.eventCallback('onComplete', () => {
                this.busy = false;
            });
            tl.play(0);
        } else {
            this.busy = false;
        }
    }

    playClose() {
        if (this.openTl) this.openTl.kill();
        const { panel, preLayers, itemEls, numberEls, menuImage } = this.refs;
        const { position } = this.options;
        const offscreen = position === 'left' ? -100 : 100;

        const all = [...preLayers, panel];

        if (this.closeTween) this.closeTween.kill();

        this.closeTween = gsap.to(all, {
            xPercent: offscreen,
            duration: 0.32,
            ease: 'power3.in',
            overwrite: 'auto',
            onComplete: () => {
                if (itemEls.length) gsap.set(itemEls, { yPercent: 140, rotate: 10 });
                if (numberEls.length) gsap.set(numberEls, { '--sm-num-opacity': 0 });
                if (menuImage) gsap.set(menuImage, { opacity: 0, y: 30 }); // Reset image
                this.busy = false;
            }
        });
    }

    animateIcon(opening) {
        if (this.spinTween) this.spinTween.kill();
        if (opening) {
            this.spinTween = gsap.to(this.refs.icon, { rotate: 225, duration: 0.8, ease: 'power4.out', overwrite: 'auto' });
        } else {
            this.spinTween = gsap.to(this.refs.icon, { rotate: 0, duration: 0.35, ease: 'power3.inOut', overwrite: 'auto' });
        }
    }

    animateColor(opening) {
        const { changeMenuColorOnOpen, openMenuButtonColor, menuButtonColor } = this.options;
        if (!this.refs.toggleBtn) return;

        if (this.colorTween) this.colorTween.kill();

        if (changeMenuColorOnOpen) {
            const targetColor = opening ? openMenuButtonColor : menuButtonColor;
            this.colorTween = gsap.to(this.refs.toggleBtn, {
                color: targetColor,
                delay: 0.18,
                duration: 0.3,
                ease: 'power2.out'
            });
        } else {
            gsap.set(this.refs.toggleBtn, { color: menuButtonColor });
        }
    }

    animateText(opening) {
        const currentLabel = opening ? '导航' : '关闭'; // Updated labels
        const targetLabel = opening ? '关闭' : '导航'; // Updated labels
        const cycles = 3;
        const seq = [currentLabel];
        let last = currentLabel;
        for (let i = 0; i < cycles; i++) {
            last = last === '导航' ? '关闭' : '导航'; // Updated labels logic
            seq.push(last);
        }
        if (last !== targetLabel) seq.push(targetLabel);
        seq.push(targetLabel);

        // Update DOM
        this.refs.textInner.innerHTML = seq.map(l => `<span class="sm-toggle-line">${l}</span>`).join('');

        gsap.set(this.refs.textInner, { yPercent: 0 });
        const lineCount = seq.length;
        const finalShift = ((lineCount - 1) / lineCount) * 100;

        if (this.textCycleAnim) this.textCycleAnim.kill();
        this.textCycleAnim = gsap.to(this.refs.textInner, {
            yPercent: -finalShift,
            duration: 0.5 + lineCount * 0.07,
            ease: 'power4.out'
        });
    }

    toggleMenu() {
        const target = !this.state.open;
        this.state.open = target;

        this.refs.wrapper.dataset.open = target ? "true" : undefined;
        this.refs.panel.setAttribute('aria-hidden', !target);
        this.refs.toggleBtn.setAttribute('aria-expanded', target);

        if (target) {
            if (this.options.onMenuOpen) this.options.onMenuOpen();
            this.playOpen();
        } else {
            if (this.options.onMenuClose) this.options.onMenuClose();
            this.playClose();
        }

        this.animateIcon(target);
        this.animateColor(target);
        this.animateText(target);
    }

    closeMenu() {
        if (this.state.open) {
            this.toggleMenu();
        }
    }

    bindEvents() {
        this.refs.toggleBtn.addEventListener('click', () => this.toggleMenu());

        if (this.options.closeOnClickAway) {
            document.addEventListener('mousedown', (e) => {
                if (!this.state.open) return;
                if (this.refs.panel && !this.refs.panel.contains(e.target) &&
                    this.refs.toggleBtn && !this.refs.toggleBtn.contains(e.target)) {
                    this.closeMenu();
                }
            });
        }
    }
}
