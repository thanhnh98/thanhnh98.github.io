// Header Component Loader
class HeaderLoader {
    constructor() {
        this.currentPage = this.getCurrentPage();
        this.adsenseClient = 'ca-pub-3395045728500314';
    }

    getCurrentPage() {
        const path = window.location.pathname;
        const normalizedPath = path.replace(/\/$/, '');
        const filename = path.split('/').pop();
        
        if (filename === 'lich-am-hom-nay.html' || normalizedPath === '/lich-am-hom-nay') {
            return 'lich-am-hom-nay';
        } else if (filename === 'van-khan.html' || normalizedPath === '/van-khan') {
            return 'van-khan';
        } else if (filename === 'mon-an-tet.html') {
            return 'mon-an-tet';
        } else if (filename === 'loi-chuc-tet.html') {
            return 'loi-chuc';
        } else if (
            filename === 'qrcode.html' ||
            normalizedPath === '/qrcode' ||
            filename === 'qrcode' ||
            normalizedPath === '/qr-code' ||
            path === '/qr-code/' ||
            (filename === 'index.html' && path.includes('/qr-code'))
        ) {
            return 'qrcode';
        } else if (filename === 'cua-hang.html' || normalizedPath === '/cua-hang') {
            return 'cua-hang';
        } else if (filename === 'ung-dung.html' || normalizedPath === '/ung-dung') {
            return 'app';
        } else if (
            filename === 'su-kien-quan-trong.html' ||
            normalizedPath === '/su-kien-quan-trong' ||
            path.indexOf('/su-kien/') !== -1
        ) {
            return 'events';
        } else if (normalizedPath === '/nghi-he') {
            return 'summer';
        } else if (normalizedPath === '/sap-co-luong') {
            return 'payday';
        } else if (normalizedPath === '/lang-sap-tet' || path === '/lang-sap-tet/index.html') {
            return 'lang-sap-tet';
        } else if (normalizedPath === '/sap-cuoi') {
            return 'wedding';
        } else if (
            filename === 'tin-tuc.html' ||
            normalizedPath === '/tin-tuc' ||
            path.indexOf('/tin-tuc/') !== -1
        ) {
            return 'tin-tuc';
        } else if (
            filename === 'tro-choi-tet.html' ||
            normalizedPath === '/tro-choi-tet' ||
            filename === 'noi-chu.html' ||
            normalizedPath === '/noi-chu' ||
            filename === 'ngua-phi-don-tet.html' ||
            normalizedPath === '/ngua-phi-don-tet' ||
            filename === 'o-an-quan.html' ||
            normalizedPath === '/o-an-quan' ||
            filename === 'xep-banh-chung.html' ||
            normalizedPath === '/xep-banh-chung'
        ) {
            return 'games';
        } else if (filename === 'index.html' || filename === '') {
            const hash = window.location.hash;
            if (hash === '#app-intro') return 'app';
            if (hash) {
                return hash.substring(1); // Remove # from hash
            }
            return 'countdown'; // Default to countdown for index page
        }
        return 'index';
    }

    async loadHeader() {
        try {
            this.ensureAdsenseScript();

            // Use absolute URL to work from any directory level
            // Get the origin (protocol + hostname + port) and construct full URL
            const origin = window.location.origin;
            const headerPath = origin + '/components/header.html';
            const response = await fetch(headerPath);
            const headerHTML = await response.text();
            
            // Insert header into the page
            const headerContainer = document.getElementById('header-container');
            if (headerContainer) {
                headerContainer.innerHTML = headerHTML;
            } else {
                // If no container, insert at the beginning of body
                document.body.insertAdjacentHTML('afterbegin', headerHTML);
            }

            const englishEquivalent = {
                '/noel.html': '/christmas',
                '/tet-2027-la-ngay-nao/': '/when-is-tet-in-vietnam/'
            }[window.location.pathname];
            if (englishEquivalent && new URLSearchParams(window.location.search).get('lang') !== 'en') {
                document.querySelector('#header-container [data-site-lang-toggle]')?.setAttribute('href', englishEquivalent);
            }

            // Set active state
            if (document.getElementById('countdown-share-dialog')) {
                const menu = document.querySelector('.mobile-menu-toggle');
                const share = document.createElement('button');
                share.type = 'button';
                share.className = 'home-header-share';
                share.setAttribute('aria-label', 'Chia sẻ ảnh đếm ngược Tết');
                share.setAttribute('aria-haspopup', 'dialog');
                share.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>';
                const app = document.createElement('a');
                app.className = 'home-header-app';
                app.href = '#app-intro';
                app.setAttribute('data-home-smart-app', '');
                app.setAttribute('data-home-smart-app-source', 'header');
                app.setAttribute('aria-label', 'Mở hoặc tải ứng dụng Sắp Tết');
                app.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 17v3h14v-3"/></svg>';
                menu?.before(app, share);
                document.dispatchEvent(new CustomEvent('home-header-ready'));
            }
            this.setActiveNavItem();
            
            // Add navigation event listeners
            this.addNavigationListeners();
            
            // Add mobile menu toggle listener
            this.addMobileMenuListener();
            
            // Scroll to #app-intro when clicking Ứng dụng
            this.addAppIntroScrollListener();
            
            // Khi vào trang chủ với hash #app-intro thì cuộn mượt tới section
            const path = window.location.pathname;
            const isIndex = path === '/' || path.endsWith('/') || path.endsWith('index.html');
            if (isIndex && window.location.hash === '#app-intro') {
                setTimeout(() => {
                    document.getElementById('app-intro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
            
            // Initialize Lucide icons in the header
            this.initIcons();
            
        } catch (error) {
            console.error('Error loading header:', error);
            // Fallback: keep existing header if loading fails
        }
    }

    ensureAdsenseScript() {
        const scriptSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${this.adsenseClient}`;
        const existingScript = document.querySelector(`script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]`);
        if (existingScript) {
            return;
        }

        // The async script serves both manual units and Auto ads. Other pages
        // wait for idle; the short-visit homepage starts earlier below.
        const inject = () => {
            if (document.querySelector(`script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]`)) return;
            const script = document.createElement('script');
            script.async = true;
            script.crossOrigin = 'anonymous';
            script.src = scriptSrc;
            document.head.appendChild(script);
        };
        // Homepage visitors often leave after reading the countdown. Start the async
        // request after HTML parsing, without waiting for all images or idle time.
        if (document.body?.hasAttribute('data-home-manual-ads')) {
            if (['saptet.vn', 'www.saptet.vn'].includes(window.location.hostname)) inject();
            return;
        }
        const whenIdle = () => {
            if ('requestIdleCallback' in window) window.requestIdleCallback(inject, { timeout: 3000 });
            else window.setTimeout(inject, 1500);
        };
        if (document.readyState === 'complete') whenIdle();
        else window.addEventListener('load', whenIdle, { once: true });
    }

    setActiveNavItem() {
        const navLinks = document.querySelectorAll('nav a[data-page]');
        navLinks.forEach(link => {
            link.classList.remove('active');
            link.removeAttribute('aria-current');
            if (link.dataset.page === this.currentPage) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        });
    }

    addNavigationListeners() {
        const navLinks = document.querySelectorAll('nav a');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                // Remove active class from all links
                navLinks.forEach(l => l.classList.remove('active'));
                // Add active class to clicked link
                link.classList.add('active');
                
                // Close mobile menu on link click
                const nav = document.querySelector('nav');
                const mobileToggle = document.querySelector('.mobile-menu-toggle');
                if (nav) {
                    nav.classList.remove('mobile-menu-open');
                }
                if (mobileToggle) {
                    mobileToggle.setAttribute('aria-expanded', 'false');
                    mobileToggle.classList.remove('active');
                }
                
                // Close expandable menu on link click
                const navExpandable = document.querySelector('.nav-expandable');
                if (navExpandable && navExpandable.classList.contains('expanded')) {
                    navExpandable.classList.remove('expanded');
                    const seeMoreBtn = document.querySelector('.see-more-btn');
                    const seeMoreText = seeMoreBtn?.querySelector('.see-more-text');
                    seeMoreBtn?.setAttribute('aria-expanded', 'false');
                    if (seeMoreText) {
                        seeMoreText.textContent = 'Thêm';
                    }
                }
            });
        });
    }

    addAppIntroScrollListener() {
        document.querySelectorAll('a[href*="#app-intro"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const path = window.location.pathname;
                const isIndex = path === '/' || path.endsWith('/') || path.endsWith('index.html');
                if (isIndex) {
                    const appSection = document.getElementById('app-intro');
                    if (appSection) {
                        e.preventDefault();
                        appSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            });
        });
    }
    
    addMobileMenuListener() {
        const mobileToggle = document.querySelector('.mobile-menu-toggle');
        const nav = document.querySelector('nav');
        
        if (mobileToggle && nav) {
            mobileToggle.addEventListener('click', () => {
                const isOpen = nav.classList.toggle('mobile-menu-open');
                mobileToggle.classList.toggle('active', isOpen);
                mobileToggle.setAttribute('aria-expanded', String(isOpen));
            });
            
            // Close menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!e.target.closest('header') && nav.classList.contains('mobile-menu-open')) {
                    nav.classList.remove('mobile-menu-open');
                    mobileToggle.classList.remove('active');
                    mobileToggle.setAttribute('aria-expanded', 'false');
                }
            });
        }
        
        // Add See More button functionality
        this.addSeeMoreListener();
    }
    
    addSeeMoreListener() {
        const seeMoreBtn = document.querySelector('.see-more-btn');
        const navExpandable = document.querySelector('.nav-expandable');
        
        if (seeMoreBtn && navExpandable) {
            seeMoreBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const isExpanded = navExpandable.classList.toggle('expanded');
                seeMoreBtn.setAttribute('aria-expanded', String(isExpanded));
                
                // Update button text
                const seeMoreText = seeMoreBtn.querySelector('.see-more-text');
                if (seeMoreText) {
                    seeMoreText.textContent = isExpanded ? 'Thu gọn' : 'Thêm';
                }
            });
            
            // Close dropdown when clicking outside on desktop
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.nav-expandable') && navExpandable.classList.contains('expanded')) {
                    navExpandable.classList.remove('expanded');
                    seeMoreBtn.setAttribute('aria-expanded', 'false');
                    const seeMoreText = seeMoreBtn.querySelector('.see-more-text');
                    if (seeMoreText) {
                        seeMoreText.textContent = 'Thêm';
                    }
                }
            });
        }
    }

    // Method to update active state when hash changes
    updateActiveState() {
        this.currentPage = this.getCurrentPage();
        this.setActiveNavItem();
    }
    
    // Initialize Lucide icons
    initIcons() {
        const loadLucideScript = () => {
            return new Promise((resolve, reject) => {
                if (typeof lucide !== 'undefined' && lucide.createIcons) {
                    resolve();
                    return;
                }

                const existing = document.querySelector('script[data-lucide-loader="true"]');
                if (existing) {
                    existing.addEventListener('load', () => resolve(), { once: true });
                    existing.addEventListener('error', () => reject(new Error('Lucide load error')), { once: true });
                    return;
                }

                const script = document.createElement('script');
                script.src = 'https://unpkg.com/lucide@1.48.0/dist/umd/lucide.min.js';
                script.async = true;
                script.setAttribute('data-lucide-loader', 'true');
                script.addEventListener('load', () => resolve(), { once: true });
                script.addEventListener('error', () => reject(new Error('Lucide load error')), { once: true });
                document.head.appendChild(script);
            });
        };

        loadLucideScript()
            .then(() => {
                if (typeof lucide !== 'undefined' && lucide.createIcons) {
                    lucide.createIcons();
                } else if (typeof initIcons === 'function') {
                    initIcons();
                }
            })
            .catch(() => {
                if (typeof initIcons === 'function') {
                    initIcons();
                } else {
                    console.warn('Unable to initialize icons for header');
                }
            });
    }
}

// Initialize header loader when DOM is ready
if (new URLSearchParams(window.location.search).get('lang') === 'en') {
    const siteLanguageScript = document.createElement('script');
    siteLanguageScript.src = '/js/site-language.js?v=20261023-events';
    document.head.appendChild(siteLanguageScript);
}

document.addEventListener('DOMContentLoaded', () => {
    const headerLoader = new HeaderLoader();
    headerLoader.loadHeader();
    
    // Listen for hash changes to update active state
    window.addEventListener('hashchange', () => {
        headerLoader.updateActiveState();
    });
    
    // Make headerLoader globally available for debugging
    window.headerLoader = headerLoader;
});
