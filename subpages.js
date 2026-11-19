(() => {
  'use strict';
  const header = document.getElementById('site-header');
  const menuButton = document.getElementById('menu-toggle');
  const navigation = document.getElementById('main-nav');
  const progressBar = document.getElementById('scroll-progress-bar');
  const privacyDialog = document.getElementById('privacy-dialog');

  const setMenu = (open) => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    navigation.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open && window.innerWidth < 1024);
  };

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', (event) => {
      if (menuButton.getAttribute('aria-expanded') === 'true' && header && !header.contains(event.target)) setMenu(false);
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) setMenu(false); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });
  }

  let ticking = false;
  const updateOnScroll = () => {
    const top = window.scrollY || document.documentElement.scrollTop;
    const available = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${available > 0 ? Math.min(top / available, 1) : 0})`;
    if (header) header.classList.toggle('scrolled', top > 16);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateOnScroll);
      ticking = true;
    }
  }, { passive: true });
  updateOnScroll();

  document.querySelectorAll('.content-faq details').forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open && typeof window.VDTrack === 'function') {
        window.VDTrack('faq_open', { question: item.querySelector('summary span')?.textContent.trim() || '' });
      }
    });
  });

  const privacyOpen = document.getElementById('privacy-open');
  if (privacyOpen && privacyDialog) privacyOpen.addEventListener('click', () => privacyDialog.showModal());
  const privacyClose = document.querySelector('[data-close-privacy]');
  if (privacyClose && privacyDialog) privacyClose.addEventListener('click', () => privacyDialog.close());
  if (privacyDialog) {
    privacyDialog.addEventListener('click', (event) => {
      if (event.target !== privacyDialog) return;
      const bounds = privacyDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) privacyDialog.close();
    });
  }

  const year = document.getElementById('current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
