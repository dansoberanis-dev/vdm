(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = (name, parameters = {}) => {
    if (typeof window.VDTrack === 'function') window.VDTrack(name, parameters);
    else window.dataLayer.push({ event: name, ...parameters });
  };

  /* Header, navigation and reading progress */
  const header = $('#site-header');
  const menuButton = $('#menu-toggle');
  const navigation = $('#main-nav');
  const progressBar = $('#scroll-progress-bar');
  const heroMedia = $('.hero-media');

  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    navigation.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open && window.innerWidth < 1024);
  };

  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  $$('a', navigation).forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (event) => {
    if (menuButton.getAttribute('aria-expanded') === 'true' && !header.contains(event.target)) setMenu(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 1024) setMenu(false);
  });

  let ticking = false;
  const updateOnScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const available = document.documentElement.scrollHeight - window.innerHeight;
    const progress = available > 0 ? Math.min(scrollTop / available, 1) : 0;
    progressBar.style.transform = `scaleX(${progress})`;
    header.classList.toggle('scrolled', scrollTop > 16);

    const heroPanel = document.querySelector('.hero-panel');
    if (!reduceMotion && heroPanel && scrollTop < window.innerHeight * 1.2) {
      heroPanel.style.transform = `translate3d(0, ${Math.min(scrollTop * 0.06, 46)}px, 0)`;
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateOnScroll);
      ticking = true;
    }
  }, { passive: true });
  updateOnScroll();

  /* No desktop a midia acompanha a altura exata do bloco de texto do hero. */
  const heroSection = $('.hero');
  const heroCopy = $('.hero-copy');
  const sizeHeroMedia = () => {
    if (!heroSection || !heroCopy) return;
    if (window.innerWidth < 1024) {
      heroSection.style.removeProperty('--hero-media-height');
      heroSection.style.removeProperty('--hero-media-width');
      heroSection.style.removeProperty('--hero-fade-w');
      heroSection.style.removeProperty('--hero-media-shift');
      const sectionBox = heroSection.getBoundingClientRect();
      const copyBox = heroCopy.getBoundingClientRect();
      const videoSize = Math.round(window.innerWidth);
      const mediaTop = Math.round(copyBox.bottom - sectionBox.top + 20);
      heroSection.style.setProperty('--hero-video-h', `${videoSize}px`);
      heroSection.style.setProperty('--hero-media-top', `${mediaTop}px`);
      return;
    }
    heroSection.style.removeProperty('--hero-video-h');
    const sectionBox = heroSection.getBoundingClientRect();
    const copyBox = heroCopy.getBoundingClientRect();
    const copyRightEdge = Math.round(copyBox.right);
    const availableWidth = Math.round(sectionBox.width - copyRightEdge - 20);
    const mediaWidth = Math.round(Math.min(copyBox.height * 1.3, availableWidth, sectionBox.height - 232));
    const mediaHeight = mediaWidth;
    const mediaTop = Math.round(copyBox.top - sectionBox.top + (copyBox.height - mediaHeight) / 2);
    heroSection.style.setProperty('--hero-media-top', `${mediaTop}px`);
    heroSection.style.setProperty('--hero-media-height', `${mediaHeight}px`);
    heroSection.style.setProperty('--hero-media-width', `${mediaWidth}px`);
    const fadeW = Math.round(Math.min(132, Math.max(84, availableWidth * 0.18)));
    heroSection.style.setProperty('--hero-fade-w', `${fadeW}px`);
    /* Recua a foto para longe da borda (até 56px), mas só o quanto couber sem passar por baixo do parágrafo. */
    const leadEl = $('.hero-lead');
    let leadRight = copyRightEdge;
    if (leadEl) {
      const rg = document.createRange();
      rg.selectNodeContents(leadEl);
      leadRight = Math.max(copyRightEdge, ...Array.from(rg.getClientRects()).map((r) => r.right));
    }
    const roomShift = Math.floor(sectionBox.right - mediaWidth - fadeW - (leadRight + 24));
    heroSection.style.setProperty('--hero-media-shift', `${Math.max(20, Math.min(56, roomShift))}px`);
  };
  sizeHeroMedia();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeHeroMedia);
  let heroSizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(heroSizeTimer);
    heroSizeTimer = window.setTimeout(sizeHeroMedia, 120);
  });

  /* Hero media panel: sempre visivel (video ou fotos de fallback). */
  const heroMediaPanel = $('.hero-panel');
  if (heroMediaPanel) {
    const showPanel = () => heroMediaPanel.classList.add('is-visible');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) showPanel();
    else window.setTimeout(showPanel, 180);
  }

  /* Decorative hero video: plays only on capable connections and visible tabs. */
  const heroVideo = $('#hero-video');
  if (heroVideo && heroMedia) {
    const videoMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const saveData = navigator.connection && navigator.connection.saveData === true;
    let videoObserver = null;
    const pauseVideo = () => { if (!heroVideo.paused) heroVideo.pause(); };
    if (videoMotion.matches) { heroVideo.autoplay = false; pauseVideo(); }
    const playVideo = () => {
      if (videoMotion.matches || saveData || document.hidden) return;
      const attempt = heroVideo.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
    };
    const heroPanel = $('.hero-panel');
    const heroSectionEl = heroPanel ? heroPanel.closest('.hero') : null;
    const setVideoState = (on) => {
      heroPanel.classList.toggle('has-video', on);
      if (heroSectionEl) heroSectionEl.classList.toggle('has-video', on);
    };
    const revealVideo = () => {
      if (videoMotion.matches) return;
      setVideoState(true);
      window.requestAnimationFrame(() => heroVideo.classList.add('is-ready'));
    };

    /* Uma unica fonte por viewport: evita baixar o arquivo da outra composicao. */
    const sourceForViewport = () => {
      const sources = $$('source', heroVideo);
      const desktopSource = sources.find((item) => Number(item.dataset.minWidth) > 0);
      const mobileSource = sources.find((item) => item.dataset.mobile === 'true');
      return window.innerWidth >= 1024 ? (desktopSource || mobileSource) : (mobileSource || desktopSource);
    };
    const applySource = () => {
      const source = sourceForViewport();
      if (!source || heroVideo.dataset.activeSrc === source.src) return;
      heroVideo.dataset.activeSrc = source.src;
      heroVideo.poster = source.dataset.mobile === 'true' ? 'assets/hero-video-poster-640.jpg' : 'assets/hero-video-poster.jpg';
      heroVideo.src = source.src;
      heroVideo.load();
      playVideo();
    };
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const source = sourceForViewport();
        if (source && heroVideo.dataset.activeSrc !== source.src) {
          heroVideo.classList.remove('is-ready');
          setVideoState(false);
          applySource();
        }
      }, 250);
    });

    if (!saveData && !videoMotion.matches) {
      applySource();
      heroVideo.addEventListener('loadeddata', revealVideo, { once: true });
      heroVideo.addEventListener('playing', revealVideo, { once: true });
      if (heroVideo.readyState >= 2) revealVideo();
      if ('IntersectionObserver' in window) {
        videoObserver = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) playVideo();
          else pauseVideo();
        }, { threshold: 0.12 });
        videoObserver.observe(heroVideo);
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) pauseVideo();
        else playVideo();
      });
      window.addEventListener('pagehide', pauseVideo);
      window.addEventListener('pageshow', playVideo);
      const handleVideoMotion = () => {
        if (videoMotion.matches) {
          pauseVideo();
          heroVideo.currentTime = 0;
          setVideoState(false);
          heroVideo.classList.remove('is-ready');
        } else {
          applySource();
          playVideo();
          if (heroVideo.readyState >= 2) revealVideo();
        }
      };
      if (typeof videoMotion.addEventListener === 'function') videoMotion.addEventListener('change', handleVideoMotion);
      else videoMotion.addListener(handleVideoMotion);
      playVideo();
    }

    window.addEventListener('beforeunload', () => { if (videoObserver) videoObserver.disconnect(); }, { once: true });
  }

  /* Decorative hero slideshow: progressive, pausable and motion-aware. */
  const heroSlideshow = $('.hero-slideshow');
  if (heroSlideshow) {
    const slides = $$('.hero-slide', heroSlideshow);
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let currentSlide = 0;
    let slideshowTimer = 0;
    let heroInView = true;

    const loadSlide = (index) => {
      const image = $('img', slides[index]);
      if (!image || image.dataset.loaded === 'true' || !image.dataset.src) return;
      if (image.dataset.srcset) image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
      image.dataset.loaded = 'true';
    };

    const videoIsActive = () => Boolean(document.querySelector('.hero-panel.has-video'));
    const preloadSlides = () => {
      if (motionPreference.matches || videoIsActive()) return;
      slides.forEach((slide, index) => { if (index > 0) loadSlide(index); });
    };

    const showSlide = (index) => {
      currentSlide = index;
      slides.forEach((slide, slideIndex) => slide.classList.toggle('is-active', slideIndex === currentSlide));
      const noteIndex = $('.hero-note-index');
      if (noteIndex) noteIndex.textContent = `VD / ${String(currentSlide + 1).padStart(2, '0')}`;
      loadSlide((currentSlide + 1) % slides.length);
    };

    const stopSlideshow = () => {
      if (slideshowTimer) window.clearTimeout(slideshowTimer);
      slideshowTimer = 0;
    };

    const scheduleSlideshow = () => {
      stopSlideshow();
      if (slides.length < 2 || motionPreference.matches || document.hidden || !heroInView || videoIsActive()) return;
      slideshowTimer = window.setTimeout(() => {
        showSlide((currentSlide + 1) % slides.length);
        scheduleSlideshow();
      }, 6500);
    };

    if ('IntersectionObserver' in window) {
      const heroObserver = new IntersectionObserver((entries) => {
        heroInView = entries[0].isIntersecting;
        scheduleSlideshow();
      }, { threshold: 0.05 });
      heroObserver.observe(heroSlideshow);
    }

    document.addEventListener('visibilitychange', scheduleSlideshow);
    window.addEventListener('pagehide', stopSlideshow);
    window.addEventListener('pageshow', scheduleSlideshow);

    const handleMotionPreference = () => {
      if (motionPreference.matches) showSlide(0);
      else preloadSlides();
      scheduleSlideshow();
    };
    if (typeof motionPreference.addEventListener === 'function') motionPreference.addEventListener('change', handleMotionPreference);
    else motionPreference.addListener(handleMotionPreference);

    if ('requestIdleCallback' in window) window.requestIdleCallback(preloadSlides, { timeout: 2200 });
    else window.setTimeout(preloadSlides, 1400);
    scheduleSlideshow();
  }

  /* Section entrance transitions */
  const revealItems = $$('.reveal, .reveal-media');
  const staggerGroups = [
    { items: $$('.facts-grid .fact'), step: 0.08 },
    { items: $$('.services-grid .service-card'), step: 0.11 },
    { items: $$('.home-hub-grid .home-hub-card'), step: 0.1 },
    { items: $$('.process-list li'), step: 0.14 },
    { items: $$('.gallery-grid .project-card'), step: 0.065 },
    { items: $$('.values-list article'), step: 0.1 },
    { items: $$('.faq-list .faq-item'), step: 0.055 }
  ];
  staggerGroups.forEach(({ items, step }) => items.forEach((item, index) => {
    item.style.setProperty('--delay', `${(index * step).toFixed(3)}s`);
  }));

  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('in-view'));
  }

  /* Current section in desktop navigation */
  const navSectionLinks = $$('.main-nav > a[href^="#"]:not(.nav-cta)');
  const observedSections = navSectionLinks.map((link) => $(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navSectionLinks.forEach((link) => {
          const active = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  /* Service details */
  const services = {
    projecao: {
      number: '01 / 06',
      title: 'Projeção',
      image: 'assets/servico-projecao.webp',
      alt: 'Projeção em apresentação corporativa realizada pela VDEMETRIO',
      description: 'Imagens com cores vibrantes e luminosidade adequada para cada ambiente. A VDEMETRIO oferece locação de projetores multimídia em diária e em planos de médio e longo prazo, com orientação para escolher a configuração compatível com o espaço e o público.',
      items: ['Projetores de 3.000, 3.500, 5.000, 7.000 e 10.000 lúmens', 'Marcas como Sony, Epson, Panasonic e Sanyo, conforme disponibilidade', 'Telões para projeção e TVs LED UHD em diferentes medidas', 'Acessórios e suporte para apresentações'],
      use: 'Palestras, treinamentos, reuniões, congressos, aulas, cenários e eventos corporativos.',
      formValue: 'Projeção / datashow / telão'
    },
    informatica: {
      number: '02 / 06',
      title: 'Informática',
      image: 'assets/servico-informatica.webp',
      alt: 'Notebook para locação em eventos e treinamentos',
      description: 'Equipamentos atualizados para manter apresentações, treinamentos e operações em movimento. A locação evita investimento em um parque próprio e oferece a configuração necessária para o período do seu projeto.',
      items: ['Notebooks para apresentações e operação', 'Desktops para treinamentos e estações de trabalho', 'Equipamentos para cenários e filmagens', 'Condições para necessidades pontuais ou recorrentes, sob consulta'],
      use: 'Treinamentos, salas de apoio, credenciamento, apresentações, produção de conteúdo e cenografia.',
      formValue: 'Informática / notebooks / desktops'
    },
    iluminacao: {
      number: '03 / 06',
      title: 'Iluminação',
      image: 'assets/servico-iluminacao.webp',
      alt: 'Iluminação cênica para palco e apresentações',
      description: 'A luz certa valoriza o palco, orienta o olhar e constrói a atmosfera do evento. O projeto considera o espaço, a programação e o efeito desejado para combinar função técnica e impacto visual.',
      items: ['Iluminação cênica para apresentações e shows', 'Iluminação decorativa para ambientes', 'Soluções para eventos internos e externos', 'Canhões e recursos de iluminação digital, conforme o projeto'],
      use: 'Shows, palcos, lançamentos, festas, ambientação de estandes e eventos corporativos.',
      formValue: 'Iluminação cênica ou decorativa'
    },
    sonorizacao: {
      number: '04 / 06',
      title: 'Sonorização',
      image: 'assets/servico-sonorizacao.webp',
      alt: 'Mesa de som digital para operação de eventos',
      description: 'Do discurso à apresentação musical, cada mensagem precisa chegar com clareza. A VDEMETRIO combina caixas, mesas e microfones ao formato do evento e às características do local.',
      items: ['Caixas de som ativas e mesas de som', 'Microfones de lapela e headset', 'Microfones de mão com ou sem fio', 'Kits de sonorização dimensionados para o ambiente'],
      use: 'Palestras, plenárias, reuniões, eventos corporativos, festas, apresentações e grandes espetáculos.',
      formValue: 'Sonorização e microfones'
    },
    livestream: {
      number: '05 / 06',
      title: 'Live stream',
      image: 'assets/servico-livestream.webp',
      alt: 'Estrutura de gravação e transmissão de evento',
      description: 'Leve a experiência do evento para quem está fora do espaço. A estrutura de gravação e transmissão online combina captação de imagem e áudio com a operação necessária para uma entrega consistente.',
      items: ['Transmissão online de eventos', 'Gravação de apresentações e conteúdo', 'Captação de áudio e imagem', 'Estrutura técnica definida conforme plataforma, local e formato'],
      use: 'Eventos híbridos, palestras, congressos, aulas, lançamentos e encontros corporativos.',
      formValue: 'Live stream / gravação'
    },
    estruturas: {
      number: '06 / 06',
      title: 'Estruturas',
      image: 'assets/servico-estruturas.webp',
      alt: 'Palco, painel de LED e estrutura para evento corporativo',
      description: 'A infraestrutura reúne todos os elementos da produção. A VDEMETRIO oferece recursos modulares e soluções complementares para compor o evento com funcionalidade, presença visual e adequação ao espaço.',
      items: ['Palcos praticáveis em módulos de 2 × 1 m, com alturas reguláveis de 20, 40 e 60 cm', 'Painéis de LED de alta resolução', 'Tendas e estruturas complementares', 'Geradores de energia de até 120 kVA, conforme disponibilidade e projeto'],
      use: 'Palcos, feiras, estandes, formaturas, apresentações, eventos internos e externos.',
      formValue: 'Palco e estruturas'
    }
  };

  const serviceDialog = $('#service-dialog');
  const serviceDialogImage = $('#service-dialog-image');
  const serviceDialogCTA = $('#service-dialog-cta');
  const quoteForm = $('#quote-form');
  const serviceSelect = $('#service');
  let activeService = null;

  const syncDialogState = () => {
    document.body.classList.toggle('dialog-open', Boolean($('dialog[open]')));
  };

  const openService = (key) => {
    const service = services[key];
    if (!service) return;
    activeService = service;
    $('#service-dialog-number').textContent = service.number;
    $('#service-dialog-title').textContent = service.title;
    $('#service-dialog-description').textContent = service.description;
    $('#service-dialog-use').textContent = service.use;
    serviceDialogImage.src = service.image;
    serviceDialogImage.alt = service.alt;
    const list = $('#service-dialog-list');
    list.replaceChildren(...service.items.map((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    }));
    if (!serviceDialog.open) serviceDialog.showModal();
    syncDialogState();
    serviceDialog.scrollTop = 0;
    track('view_service', { service_name: service.title });
  };

  $$('[data-service]').forEach((button) => button.addEventListener('click', () => openService(button.dataset.service)));
  $('[data-close-dialog]', serviceDialog).addEventListener('click', () => serviceDialog.close());
  serviceDialog.addEventListener('close', syncDialogState);
  serviceDialog.addEventListener('click', (event) => {
    if (event.target !== serviceDialog) return;
    const bounds = serviceDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) serviceDialog.close();
  });
  serviceDialogCTA.addEventListener('click', () => {
    if (activeService) serviceSelect.value = activeService.formValue;
    serviceDialog.close();
    $('#contato').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    window.setTimeout(() => $('#name').focus({ preventScroll: true }), reduceMotion ? 0 : 650);
    track('service_quote_start', { service_name: activeService ? activeService.title : 'Não informado' });
  });
  $$('[data-service-cta]').forEach((link) => link.addEventListener('click', () => {
    serviceSelect.value = link.dataset.serviceCta;
  }));

  /* Filterable portfolio and lightbox */
  const filterButtons = $$('.filter-button');
  const projectCards = $$('.project-card');
  const lightbox = $('#lightbox');
  const lightboxImage = $('#lightbox-image');
  let currentProject = 0;

  const visibleProjects = () => projectCards.filter((card) => !card.classList.contains('is-hidden'));

  filterButtons.forEach((button) => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    projectCards.forEach((card) => {
      const categories = card.dataset.category.split(' ');
      const show = filter === 'all' || categories.includes(filter);
      card.classList.toggle('is-hidden', !show);
      if (show && !reduceMotion && typeof card.animate === 'function') {
        card.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    });
    $('#gallery-empty').hidden = visibleProjects().length > 0;
    track('filter_projects', { filter_name: filter });
  }));

  const renderLightbox = () => {
    const projects = visibleProjects();
    if (!projects.length) return;
    currentProject = (currentProject + projects.length) % projects.length;
    const project = projects[currentProject];
    const title = project.dataset.title;
    lightboxImage.src = project.dataset.image;
    lightboxImage.alt = title;
    $('#lightbox-caption').textContent = title;
    $('#lightbox-count').textContent = `${String(currentProject + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
  };

  const moveLightbox = (direction) => {
    currentProject += direction;
    renderLightbox();
  };

  projectCards.forEach((card) => card.addEventListener('click', () => {
    const projects = visibleProjects();
    currentProject = projects.indexOf(card);
    renderLightbox();
    lightbox.showModal();
    syncDialogState();
    track('view_project', { project_name: card.dataset.title });
  }));
  $('[data-close-lightbox]', lightbox).addEventListener('click', () => lightbox.close());
  $('#lightbox-prev').addEventListener('click', () => moveLightbox(-1));
  $('#lightbox-next').addEventListener('click', () => moveLightbox(1));
  lightbox.addEventListener('close', syncDialogState);
  lightbox.addEventListener('click', (event) => {
    if (event.target !== lightbox) return;
    const bounds = lightbox.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) lightbox.close();
  });
  document.addEventListener('keydown', (event) => {
    if (lightbox.open && event.key === 'ArrowRight') moveLightbox(1);
    if (lightbox.open && event.key === 'ArrowLeft') moveLightbox(-1);
    if (!lightbox.open && !serviceDialog.open && event.key === 'Escape') setMenu(false);
  });
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', (event) => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', (event) => {
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 55) moveLightbox(distance > 0 ? -1 : 1);
  }, { passive: true });

  /* FAQ: keep one answer open at a time */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => item.addEventListener('toggle', () => {
    if (!item.open) return;
    faqItems.forEach((other) => {
      if (other !== item) other.open = false;
    });
    track('faq_open', { question: $('h3', item).textContent.trim() });
  }));

  /* WhatsApp quote builder — no form data is stored */
  const nameInput = $('#name');
  const eventDate = $('#event-date');
  const now = new Date();
  const localISODate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  eventDate.min = localISODate;
  $('#current-year').textContent = String(now.getFullYear());

  nameInput.addEventListener('input', () => {
    if (nameInput.value.trim()) nameInput.closest('.field').classList.remove('invalid');
  });

  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const status = $('#form-status');
    if (!nameInput.value.trim()) {
      nameInput.closest('.field').classList.add('invalid');
      nameInput.focus();
      status.textContent = 'Preencha seu nome para continuar.';
      return;
    }

    nameInput.closest('.field').classList.remove('invalid');
    const data = new FormData(quoteForm);
    const value = (key) => String(data.get(key) || '').trim();
    const date = value('date') ? value('date').split('-').reverse().join('/') : 'A definir';
    const lines = [
      'Olá, equipe VDEMETRIO! Gostaria de solicitar uma proposta para meu evento.',
      '',
      `*Nome:* ${value('name')}`,
      value('company') ? `*Empresa:* ${value('company')}` : '',
      `*Data:* ${date}`,
      value('eventType') ? `*Formato:* ${value('eventType')}` : '',
      `*Solução:* ${value('service') || 'Ainda não sei — preciso de orientação'}`,
      value('message') ? `*Detalhes:* ${value('message')}` : '',
      '',
      'Mensagem preparada pelo site vdemetrio.com.br'
    ].filter(Boolean);

    const whatsappURL = `https://wa.me/5511957660000?text=${encodeURIComponent(lines.join('\n'))}`;
    status.textContent = 'Briefing pronto. Abrindo o WhatsApp…';
    track('generate_lead', {
      form_name: 'briefing_rapido',
      service_name: value('service') || 'orientacao',
      event_type: value('eventType') || 'nao_informado'
    });
    const newWindow = window.open(whatsappURL, '_blank', 'noopener,noreferrer');
    if (!newWindow) window.location.href = whatsappURL;
  });

  /* Privacy dialog */
  const privacyDialog = $('#privacy-dialog');
  $('#privacy-open').addEventListener('click', () => {
    privacyDialog.showModal();
    syncDialogState();
  });
  $('[data-close-privacy]', privacyDialog).addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('close', syncDialogState);
  privacyDialog.addEventListener('click', (event) => {
    if (event.target !== privacyDialog) return;
    const bounds = privacyDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) privacyDialog.close();
  });
})();
