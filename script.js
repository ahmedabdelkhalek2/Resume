(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('site-menu');
  const label = toggle ? toggle.querySelector('.menu-label') : null;
  const iconMenu = toggle ? toggle.querySelector('.icon-menu') : null;
  const iconClose = toggle ? toggle.querySelector('.icon-close') : null;

  const setMenu = (open, returnFocus = false) => {
    if (!toggle || !menu) return;

    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);

    if (label) label.textContent = open ? 'Close' : 'Menu';
    if (iconMenu) iconMenu.toggleAttribute('hidden', open);
    if (iconClose) iconClose.toggleAttribute('hidden', !open);

    if (!open && returnFocus) toggle.focus();
  };

  if (toggle && menu && header) {
    toggle.addEventListener('click', () => {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('click', (event) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (!header.contains(event.target)) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
      }
    });

    const desktop = window.matchMedia('(min-width: 761px)');
    desktop.addEventListener('change', (event) => {
      if (event.matches) setMenu(false);
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-list a[href^="#"]'));
  const sections = navLinks
    .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter((item) => item.section);

  if (sections.length) {
    let scheduled = false;
    let rafId = 0;
    let locked = false;
    let expectedY = 0;
    let lockTimer = 0;

    const setCurrent = (current) => {
      for (const item of sections) {
        if (item === current) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      }
    };

    const updateActiveSection = () => {
      scheduled = false;

      // A nav click owns the highlight while its smooth scroll is in flight.
      if (locked) return;

      const headerHeight = header ? header.getBoundingClientRect().height : 64;
      const threshold = headerHeight + Math.max(120, window.innerHeight * 0.35);
      let current = null;

      for (const item of sections) {
        if (item.section.getBoundingClientRect().top <= threshold) current = item;
      }

      // The short closing section can never reach the reading line, so bottom of page = last link.
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1];
      }

      setCurrent(current);
    };

    const requestUpdate = () => {
      if (scheduled) return;
      scheduled = true;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    const releaseLock = () => {
      locked = false;
      window.clearTimeout(lockTimer);
    };

    // Once the scroll settles on the clicked section, hand control back to the spy.
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', () => {
        if (!locked || Math.abs(window.scrollY - expectedY) > 2) return;
        if (scheduled) window.cancelAnimationFrame(rafId);
        scheduled = false;
        releaseLock();
      });
    }

    for (const item of sections) {
      item.link.addEventListener('click', () => {
        setCurrent(item);
        releaseLock();

        const scrollPadding = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const docTop = item.section.getBoundingClientRect().top + window.scrollY;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const targetY = Math.max(0, Math.min(docTop - scrollPadding, maxScroll));

        if (Math.abs(window.scrollY - targetY) > 4) {
          expectedY = targetY;
          locked = true;
          lockTimer = window.setTimeout(releaseLock, 2600);
        } else {
          // Already at the destination: drop any pending scroll update.
          if (scheduled) window.cancelAnimationFrame(rafId);
          scheduled = false;
        }
      });
    }

    // A manual scroll interrupts the smooth scroll; let the spy take over again.
    window.addEventListener('wheel', releaseLock, { passive: true });
    window.addEventListener('touchstart', releaseLock, { passive: true });
    window.addEventListener('keydown', (event) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) releaseLock();
    });

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('hashchange', requestUpdate);
    updateActiveSection();
  }
})();
