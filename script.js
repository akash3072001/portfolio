// ==========================================================================
// Minimalist iOS 26 Liquid Glass Portfolio — Interactions
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    const html = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const themeMeta = document.getElementById('theme-color-meta');
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const navLinksWrap = document.getElementById('nav-links');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const drawerLinks = Array.from(document.querySelectorAll('.drawer-link'));
    const activePill = document.querySelector('.nav-active-pill');
    const sections = Array.from(document.querySelectorAll('.scroll-section'));
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const backdrop = document.querySelector('.liquid-backdrop');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- 1. Light / Dark Liquid Glass Theme Toggle ----------
    function applyTheme(theme) {
        html.setAttribute('data-theme', theme);
        if (themeToggle) {
            themeToggle.setAttribute(
                'aria-label',
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            );
        }
        if (themeMeta) {
            themeMeta.setAttribute('content', theme === 'dark' ? '#07090d' : '#cfd6e1');
        }
        try {
            localStorage.setItem('portfolio-theme', theme);
        } catch (e) {}
    }

    const currentTheme = html.getAttribute('data-theme') || 'light';
    applyTheme(currentTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            requestAnimationFrame(() => moveActivePill(document.querySelector('.nav-link.active')));
        });
    }

    // ---------- 2. Sliding Liquid Glass Active Indicator ----------
    function moveActivePill(targetLink) {
        if (!activePill || !targetLink || !navLinksWrap) return;
        const wrapRect = navLinksWrap.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        if (linkRect.width === 0) return;

        const offsetX = linkRect.left - wrapRect.left - 3;
        activePill.style.width = `${linkRect.width}px`;
        activePill.style.transform = `translateX(${offsetX}px)`;
        activePill.style.opacity = '1';
    }

    function setActiveSection(id) {
        const navId = id === 'education' ? 'contact' : id;
        const navTarget = navLinks.find(l => l.dataset.section === navId);
        if (navTarget) {
            navLinks.forEach(l => l.classList.toggle('active', l === navTarget));
            moveActivePill(navTarget);
        }
        drawerLinks.forEach(l => l.classList.toggle('active', l.dataset.section === id));
    }

    requestAnimationFrame(() => moveActivePill(document.querySelector('.nav-link.active')));
    window.addEventListener('load', () => moveActivePill(document.querySelector('.nav-link.active')));
    window.addEventListener('resize', () => moveActivePill(document.querySelector('.nav-link.active')));

    // ---------- 3. Mobile Popover Menu ----------
    function closeDrawer() {
        if (!mobileDrawer || !mobileToggle) return;
        mobileDrawer.classList.remove('open');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.setAttribute('aria-label', 'Open menu');
    }

    if (mobileToggle && mobileDrawer) {
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = mobileDrawer.classList.toggle('open');
            mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
            mobileToggle.setAttribute('aria-expanded', String(isOpen));
            mobileToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        });

        document.addEventListener('click', (e) => {
            if (mobileDrawer.classList.contains('open') &&
                !mobileDrawer.contains(e.target) &&
                !mobileToggle.contains(e.target)) {
                closeDrawer();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeDrawer();
        });
    }

    // ---------- 4. Reliable Smooth Scroll (no navbar pill flicker!) ----------
    let scrollLockTimer = null;
    let isProgrammaticScroll = false;

    function lockScrollSpy(duration = 900) {
        isProgrammaticScroll = true;
        clearTimeout(scrollLockTimer);
        scrollLockTimer = setTimeout(() => {
            isProgrammaticScroll = false;
            updateActiveOnScroll();
        }, duration);
    }

    if ('onscrollend' in window) {
        window.addEventListener('scrollend', () => {
            if (isProgrammaticScroll) {
                isProgrammaticScroll = false;
                clearTimeout(scrollLockTimer);
                updateActiveOnScroll();
            }
        });
    }

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') return;
            const targetEl = document.querySelector(targetId);
            if (!targetEl) return;

            e.preventDefault();
            closeDrawer();

            const sectionId = targetId.slice(1);
            // Slide active pill cleanly once right to the destination
            setActiveSection(sectionId);
            lockScrollSpy(950);

            // Clamp destination cleanly within document scroll range
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            const rawTop = targetEl.getBoundingClientRect().top + window.scrollY - 96;
            const destination = sectionId === 'contact'
                ? maxScroll
                : Math.min(Math.max(0, rawTop), maxScroll);

            window.scrollTo({
                top: destination,
                behavior: reducedMotion ? 'auto' : 'smooth'
            });

            if (history.pushState) {
                history.pushState(null, null, targetId);
            }
        });
    });

    // ---------- 5. Accurate Scroll Spy (incl. bottom Contact detection) ----------
    let spyTicking = false;

    function updateActiveOnScroll() {
        if (isProgrammaticScroll || !sections.length) return;

        const scrollY = window.scrollY;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

        // If near the very top, always highlight About
        if (scrollY < 100) {
            setActiveSection('about');
            return;
        }

        // If near the very bottom, always highlight Contact
        if (maxScroll > 0 && scrollY >= maxScroll - 48) {
            setActiveSection('contact');
            return;
        }

        // Otherwise pick the last section whose top crossed the focal viewport line
        const focalLine = scrollY + Math.min(window.innerHeight * 0.34, 280);
        let activeId = sections[0].id;
        for (const sec of sections) {
            if (sec.offsetTop <= focalLine) {
                activeId = sec.id;
            }
        }
        setActiveSection(activeId);
    }

    // Subtle bounded scroll parallax on cloud horizon wallpaper behind glass
    function updateBackdropParallax() {
        if (!backdrop || reducedMotion) return;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        const shift = (progress - 0.5) * -44; // -22px to +22px, safely inside inset: -6%
        backdrop.style.setProperty('--py-slow', `${shift.toFixed(1)}px`);
    }
    updateBackdropParallax();

    window.addEventListener('scroll', () => {
        if (!spyTicking) {
            requestAnimationFrame(() => {
                updateActiveOnScroll();
                updateBackdropParallax();
                spyTicking = false;
            });
            spyTicking = true;
        }
    }, { passive: true });

    // ---------- 6. Subtle Cursor Specular Tracking (sits behind text) ----------
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (finePointer && !reducedMotion) {
        document.querySelectorAll('.specular-track').forEach(card => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                card.style.setProperty('--my', `${e.clientY - rect.top}px`);
            });
        });
    }

    // ---------- 7. Staggered Scroll Reveal ----------
    const revealItems = Array.from(document.querySelectorAll('.reveal'));
    if ('IntersectionObserver' in window && !reducedMotion) {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    obs.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -30px 0px'
        });

        revealItems.forEach((el, idx) => {
            if (el.closest('.hero-section')) {
                el.style.transitionDelay = `${Math.min(idx * 50, 200)}ms`;
            }
            revealObserver.observe(el);
        });
    } else {
        revealItems.forEach(el => el.classList.add('visible'));
    }

    // ---------- 8. Copy-to-Clipboard Pills + Toast ----------
    let toastTimer = null;
    function showToast(msg) {
        if (!toast || !toastMessage) return;
        toastMessage.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    document.querySelectorAll('[data-copy]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const value = btn.getAttribute('data-copy');
            if (!value) return;
            try {
                await navigator.clipboard.writeText(value);
                showToast(`Copied ${value}`);
            } catch (err) {
                const input = document.createElement('textarea');
                input.value = value;
                input.style.position = 'fixed';
                input.style.opacity = '0';
                document.body.appendChild(input);
                input.select();
                document.execCommand('copy');
                document.body.removeChild(input);
                showToast(`Copied ${value}`);
            }
        });
    });
});
