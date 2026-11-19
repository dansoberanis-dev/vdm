(() => {
  'use strict';

  /**
   * VDEMETRIO — measurement layer
   * 1. Set window.VDEMETRIO_CONFIG.ga4MeasurementId in config.js (example: G-ABC1234567).
   * 2. GA4 loads only after consent. All important interactions remain available in dataLayer.
   * 3. Verify the property in Search Console with the meta tag supplied by Google.
   */
  const config = window.VDEMETRIO_CONFIG || {};
  const measurementId = String(config.ga4MeasurementId || '').trim();
  const analyticsConfigured = /^G-[A-Z0-9]+$/i.test(measurementId);
  const consentKey = 'vdemetrio_analytics_consent';
  let analyticsActive = false;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };

  const readConsent = () => {
    try { return localStorage.getItem(consentKey); } catch (_) { return null; }
  };
  const saveConsent = (value) => {
    try { localStorage.setItem(consentKey, value); } catch (_) { /* Storage may be unavailable. */ }
  };

  window.VDTrack = (eventName, parameters = {}) => {
    const cleanParameters = { ...parameters };
    window.dataLayer.push({ event: eventName, ...cleanParameters });
    if (analyticsActive) window.gtag('event', eventName, cleanParameters);
  };

  const enableAnalytics = () => {
    if (!analyticsConfigured || analyticsActive) return;
    analyticsActive = true;
    window.gtag('js', new Date());
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('config', measurementId, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: true
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.id = 'ga4-script';
    document.head.appendChild(script);
  };

  if (analyticsConfigured) {
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
  }

  let consentBanner;
  const removeConsentBanner = () => {
    if (consentBanner) {
      consentBanner.remove();
      consentBanner = null;
    }
  };

  const chooseConsent = (choice) => {
    saveConsent(choice);
    removeConsentBanner();
    if (choice === 'granted') enableAnalytics();
    window.VDTrack('cookie_consent', { consent_choice: choice });
  };

  const showConsentBanner = () => {
    if (!analyticsConfigured || consentBanner) return;
    consentBanner = document.createElement('aside');
    consentBanner.className = 'cookie-consent';
    consentBanner.setAttribute('aria-label', 'Preferências de cookies');
    consentBanner.innerHTML = `
      <div>
        <strong>Você no controle.</strong>
        <p>Usamos cookies analíticos somente com sua permissão para entender a navegação e melhorar o site.</p>
        <button type="button" class="cookie-policy">Ler política de privacidade</button>
      </div>
      <div class="cookie-actions">
        <button type="button" class="cookie-reject">Recusar</button>
        <button type="button" class="cookie-accept">Aceitar analytics</button>
      </div>`;
    document.body.appendChild(consentBanner);
    consentBanner.querySelector('.cookie-accept').addEventListener('click', () => chooseConsent('granted'));
    consentBanner.querySelector('.cookie-reject').addEventListener('click', () => chooseConsent('denied'));
    consentBanner.querySelector('.cookie-policy').addEventListener('click', () => {
      const privacyButton = document.getElementById('privacy-open');
      if (privacyButton) privacyButton.click();
    });
  };

  window.VDShowCookiePreferences = showConsentBanner;

  if (analyticsConfigured) {
    const savedConsent = readConsent();
    if (savedConsent === 'granted') enableAnalytics();
    else if (savedConsent !== 'denied') showConsentBanner();

    const privacyDialog = document.getElementById('privacy-dialog');
    if (privacyDialog) {
      const preferenceButton = document.createElement('button');
      preferenceButton.type = 'button';
      preferenceButton.className = 'button button-dark cookie-preferences';
      preferenceButton.textContent = 'Revisar preferências de cookies';
      preferenceButton.addEventListener('click', () => {
        privacyDialog.close();
        showConsentBanner();
      });
      privacyDialog.appendChild(preferenceButton);
    }
  }

  /* Centralized click measurement for contact and conversion links. */
  document.addEventListener('click', (event) => {
    const element = event.target.closest('[data-track]');
    if (!element) return;
    window.VDTrack(element.dataset.track, {
      link_url: element.href || '',
      link_text: (element.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100)
    });
  });

  /* Scroll-depth milestones */
  const milestones = [25, 50, 75, 90];
  const reached = new Set();
  let scrollTicking = false;
  const measureDepth = () => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const depth = total > 0 ? Math.round(((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight) * 100) : 100;
    milestones.forEach((milestone) => {
      if (depth >= milestone && !reached.has(milestone)) {
        reached.add(milestone);
        window.VDTrack('scroll_depth', { percent: milestone });
      }
    });
    scrollTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(measureDepth);
      scrollTicking = true;
    }
  }, { passive: true });

  /* Section visibility gives a useful engagement view without collecting PII. */
  if ('IntersectionObserver' in window) {
    const viewedSections = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !viewedSections.has(entry.target.id)) {
          viewedSections.add(entry.target.id);
          window.VDTrack('section_view', { section_id: entry.target.id });
        }
      });
    }, { threshold: 0.35 });
    ['solucoes', 'producao', 'projetos', 'sobre', 'faq', 'contato'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }
})();
