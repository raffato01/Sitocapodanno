/* ==========================================================================
   MEZZANOTTE EXPRESS — Countdown Live & Evidenziazione Fermate (Ora Italiana)
   Per simulare la sera del 31 dicembre, aggiungi all'URL:
     ?sim=21:30  (31.12.2026 ore 21:30)
     ?sim=00:05  (01.01.2027 ore 00:05)
   ========================================================================== */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // Modalità Chiara / Scura (stessa palette: #111111, #F2F0E9, #FFC700)
  // --------------------------------------------------------------------------
  const THEME_KEY = 'mx-theme';
  const themeToggle = document.getElementById('theme-toggle');
  const themeToggleLabel = document.getElementById('theme-toggle-label');
  const metaThemeColor = document.getElementById('meta-theme-color');

  function applyTheme(theme, persist) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = normalized;

    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', normalized === 'light' ? '#F2F0E9' : '#111111');
    }

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', normalized === 'light' ? 'true' : 'false');
    }

    if (themeToggleLabel) {
      themeToggleLabel.textContent = normalized === 'light' ? 'SCURO' : 'CHIARO';
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, normalized);
      } catch (e) {}
    }
  }

  (function initTheme() {
    const params = new URLSearchParams(window.location.search);
    const urlTheme = params.get('theme');
    let initial = document.documentElement.dataset.theme || 'dark';

    if (urlTheme === 'light' || urlTheme === 'dark') {
      initial = urlTheme;
    } else {
      try {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === 'light' || saved === 'dark') initial = saved;
      } catch (e) {}
    }

    applyTheme(initial, false);

    if (themeToggle) {
      themeToggle.addEventListener('click', function () {
        const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
        applyTheme(current === 'light' ? 'dark' : 'light', true);
      });
    }
  })();

  const TARGET_ISO = '2027-01-01T00:00:00+01:00';
  const EVENT_WINDOW_START = Date.parse('2026-12-31T19:00:00+01:00');
  const EVENT_WINDOW_END = Date.parse('2027-01-01T06:30:00+01:00');
  const NYE_DAY_START = Date.parse('2026-12-31T00:00:00+01:00');
  const TARGET_MS = Date.parse(TARGET_ISO);

  // Supporto opzionale per testare la sera del 31 (?sim=21:30 oppure ?sim=2026-12-31T21:30)
  function getSimOffsetMs() {
    const params = new URLSearchParams(window.location.search);
    const sim = params.get('sim');
    if (!sim) return 0;

    let parsed = NaN;
    if (/^\d{2}:\d{2}$/.test(sim)) {
      const [hh] = sim.split(':').map(Number);
      const datePrefix = hh < 12 ? '2027-01-01' : '2026-12-31';
      parsed = Date.parse(`${datePrefix}T${sim}:00+01:00`);
    } else {
      const normalized = sim.includes('+') || sim.endsWith('Z') ? sim : `${sim}+01:00`;
      parsed = Date.parse(normalized);
    }

    return Number.isNaN(parsed) ? 0 : parsed - Date.now();
  }

  const simOffsetMs = getSimOffsetMs();

  function getNowMs() {
    return Date.now() + simOffsetMs;
  }

  function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
  }

  // Elementi countdown
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');
  const elDigits = document.getElementById('countdown-digits');
  const elArrived = document.getElementById('countdown-arrived');
  const elLabel = document.getElementById('countdown-label');

  // Elementi live status
  const liveBanner = document.getElementById('live-banner');
  const liveBannerText = document.getElementById('live-banner-text');

  // Righe del tabellone e menu
  const boardRows = Array.from(document.querySelectorAll('.board-row'));
  const menuStops = Array.from(document.querySelectorAll('.menu-stop'));
  const departedItems = Array.from(document.querySelectorAll('.departed-item'));
  const departedCounter = document.getElementById('departed-counter');
  const departedIntro = document.getElementById('departed-intro');

  const defaultLabels = new Map();
  boardRows.forEach((row) => {
    const labelEl = row.querySelector('[data-state-label]');
    if (labelEl) {
      defaultLabels.set(row, labelEl.textContent);
    }
  });

  function updateCountdown(nowMs) {
    const diff = TARGET_MS - nowMs;

    if (diff <= 0) {
      if (elDigits) elDigits.hidden = true;
      if (elArrived) elArrived.hidden = false;
      if (elLabel) elLabel.textContent = 'MEZZANOTTE RAGGIUNTA · 01.01.2027';
      return;
    }

    if (elDigits) elDigits.hidden = false;
    if (elArrived) elArrived.hidden = true;
    if (elLabel) elLabel.textContent = 'Arrivo previsto al capolinea tra';

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (elDays) elDays.textContent = pad2(days);
    if (elHours) elHours.textContent = pad2(hours);
    if (elMins) elMins.textContent = pad2(mins);
    if (elSecs) elSecs.textContent = pad2(secs);
  }

  function updateDepartedTrains(nowMs) {
    const isNyeOrAfter = nowMs >= NYE_DAY_START;
    let departedCount = 0;
    let nextMarked = false;

    departedItems.forEach((item) => {
      const stopMs = Date.parse(item.dataset.time);
      const statusEl = item.querySelector('.departed-item__status');
      item.classList.remove('is-departed', 'is-next');

      if (!statusEl || Number.isNaN(stopMs)) return;

      if (nowMs >= stopMs) {
        departedCount += 1;
        item.classList.add('is-departed');
        statusEl.textContent = 'PARTITO';
      } else if (isNyeOrAfter && !nextMarked) {
        nextMarked = true;
        item.classList.add('is-next');
        statusEl.textContent = 'PROSSIMO';
      } else if (isNyeOrAfter) {
        statusEl.textContent = 'IN ARRIVO';
      } else {
        statusEl.textContent = 'IN PROGRAMMA';
      }
    });

    if (departedCounter) {
      departedCounter.textContent = `${departedCount} / ${departedItems.length} PARTITI`;
    }

    if (departedIntro) {
      if (departedCount === 0) {
        departedIntro.textContent =
          "I fusi orari in cui l'anno nuovo arriverà prima che noi stappiamo la prima bottiglia.";
      } else if (departedCount < departedItems.length) {
        departedIntro.textContent =
          "Dall'altra parte del mondo qualcuno è già nel 2027 — gli altri ci arrivano prima di noi.";
      } else {
        departedIntro.textContent =
          "Dove l'anno nuovo è già arrivato prima che noi stappiamo la prima bottiglia.";
      }
    }
  }

  function updateBoardSchedule(nowMs) {
    const isEventNight = nowMs >= EVENT_WINDOW_START && nowMs <= EVENT_WINDOW_END;

    // Reset stati
    boardRows.forEach((row) => {
      row.classList.remove('is-past', 'is-active', 'is-next');
      const labelEl = row.querySelector('[data-state-label]');
      if (labelEl && defaultLabels.has(row)) {
        labelEl.textContent = defaultLabels.get(row);
      }
    });

    menuStops.forEach((stop) => stop.classList.remove('is-current-course'));

    if (!isEventNight) {
      if (liveBanner) liveBanner.hidden = true;
      return;
    }

    let activeIndex = -1;
    let nextIndex = -1;

    boardRows.forEach((row, idx) => {
      const startMs = Date.parse(row.dataset.start);
      const endMs = Date.parse(row.dataset.end);

      if (nowMs >= endMs) {
        row.classList.add('is-past');
        const labelEl = row.querySelector('[data-state-label]');
        if (labelEl) labelEl.textContent = 'PARTITO';
      } else if (nowMs >= startMs && nowMs < endMs) {
        activeIndex = idx;
      } else if (nowMs < startMs && nextIndex === -1) {
        nextIndex = idx;
      }
    });

    if (activeIndex !== -1) {
      const activeRow = boardRows[activeIndex];
      activeRow.classList.add('is-active');
      const labelEl = activeRow.querySelector('[data-state-label]');
      if (labelEl) labelEl.textContent = 'IN CORSO';
    }

    if (nextIndex !== -1) {
      const nextRow = boardRows[nextIndex];
      nextRow.classList.add('is-next');
      const labelEl = nextRow.querySelector('[data-state-label]');
      if (labelEl) labelEl.textContent = 'PROSSIMA FERMATA';
    }

    // Evidenzia anche la portata corrispondente nel Vagone Ristorante
    const highlightRow = boardRows[activeIndex !== -1 ? activeIndex : nextIndex];
    if (highlightRow) {
      const stopId = highlightRow.dataset.stopId;
      const matchingMenu = document.querySelector(`.menu-stop[data-menu-stop="${stopId}"]`);
      if (matchingMenu) {
        matchingMenu.classList.add('is-current-course');
      }
    }

    // Aggiorna banner live nel biglietto
    if (liveBanner && liveBannerText) {
      if (nextIndex !== -1) {
        const nextRow = boardRows[nextIndex];
        const timeText = nextRow.querySelector('.board-row__time')?.textContent.trim() || '';
        const destText = nextRow.querySelector('.board-row__dest')?.textContent.trim() || '';
        liveBannerText.textContent = `PROSSIMA FERMATA · ${timeText} ${destText}`;
        liveBanner.hidden = false;
      } else if (activeIndex !== -1) {
        const activeRow = boardRows[activeIndex];
        const destText = activeRow.querySelector('.board-row__dest')?.textContent.trim() || '';
        liveBannerText.textContent = `IN CORSO · ${destText}`;
        liveBanner.hidden = false;
      } else {
        liveBanner.hidden = true;
      }
    }
  }

  function tick() {
    const nowMs = getNowMs();
    updateCountdown(nowMs);
    updateDepartedTrains(nowMs);
    updateBoardSchedule(nowMs);
  }

  tick();
  window.setInterval(tick, 1000);
})();
