// Shared shell: tab bar, first-run onboarding, service worker.
// VERSION must match sw.js so a new deploy replaces the offline cache.
(function () {
  'use strict';
  var VERSION = '20261129-3';

  function svg(inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }
  var ICONS = {
    home: svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>'),
    green: svg('<path d="M5 20.5c1.6-5.2 3.6-8 7-8s5.4 2.8 7 8"/><path d="M12 12.5V4.5"/><path d="M12 4.5h6.2L16.8 7 18.2 9.4H12"/>'),
    aim: svg('<circle cx="12" cy="12" r="3.25"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5"/>'),
    scan: svg('<path d="M8 4H5v3M16 4h3v3M20 16v3h-3M8 20H5v-3"/><path d="M7 12h10"/>'),
    hand: svg('<path d="M8 11V6.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10.5V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 11V7.5a1.5 1.5 0 0 1 3 0V13c0 4-2.2 7-6.2 7H10c-2.4 0-4-1.4-4-3.5V12a1.5 1.5 0 0 1 3 0"/>')
  };

  var TABS = [
    { id: 'home', href: 'index.html', label: 'Home', icon: ICONS.home },
    { id: 'green', href: 'green-sim.html', label: 'Green', icon: ICONS.green },
    { id: 'aim', href: 'ar-view.html', label: 'Aim', icon: ICONS.aim },
    { id: 'scan', href: 'capture-mobile.html', label: 'Scan', icon: ICONS.scan }
  ];

  function mountTabs() {
    if (!document.body || document.body.dataset.tabs === 'off') return;
    var nav = document.querySelector('.tabbar');
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'tabbar';
      document.body.appendChild(nav);
    }
    nav.setAttribute('aria-label', 'Primary');
    var cur = document.body.dataset.tab || '';
    nav.innerHTML = TABS.map(function (tab) {
      var on = tab.id === cur;
      return '<a class="tab' + (on ? ' is-on' : '') + '" href="' + tab.href + '"' +
        (on ? ' aria-current="page"' : '') + '>' + tab.icon + '<span>' + tab.label + '</span></a>';
    }).join('');
  }

  var CARDS = [
    {
      icon: ICONS.green,
      eyebrow: 'How this works',
      title: 'Aim from a scan',
      body: 'Place the ball and the hole on a green you scanned, or on a practice slope. PuttGuide draws three make lines — soft, medium, and hard — that finish in the cup.'
    },
    {
      icon: ICONS.hand,
      eyebrow: 'What version 1 does not do',
      title: 'You tap. It does not see the green.',
      body: 'This version does not read the green live through the camera. The slope comes from a LiDAR scan you import. On the course you tap the ball, then the hole, and the phone lays the line on the picture.'
    },
    {
      icon: ICONS.scan,
      eyebrow: 'Before you leave the green',
      title: 'Check the scan, then aim',
      body: 'Open a PLY from LiDARo or similar in Scan and confirm it is actually the green. Aim the putt in Green, and open Aim when you want the line on the grass. Add PuttGuide to your Home Screen from Safari’s Share menu.'
    }
  ];

  function seenIntro() {
    try { return localStorage.getItem('puttguide.onboarded') === '1'; }
    catch (e) { return true; }
  }

  function mountOnboarding() {
    if (seenIntro() || document.getElementById('onboarding')) return;
    var root = document.createElement('div');
    root.id = 'onboarding';
    root.innerHTML =
      '<div id="onboard-viewport"><div id="onboard-track">' +
      CARDS.map(function (card) {
        return '<section class="ob-card"><div class="ob-ico">' + card.icon + '</div>' +
          '<p class="eyebrow">' + card.eyebrow + '</p><h2>' + card.title + '</h2><p>' + card.body + '</p></section>';
      }).join('') +
      '</div></div>' +
      '<div class="ob-dots" role="tablist" aria-label="Intro pages">' +
      CARDS.map(function (_, i) {
        return '<button type="button" data-i="' + i + '" aria-label="Page ' + (i + 1) + '"></button>';
      }).join('') +
      '</div>' +
      '<div class="ob-actions"><button type="button" class="btn btn-secondary" id="ob-back">Back</button>' +
      '<button type="button" class="btn btn-primary" id="ob-next">Next</button></div>' +
      '<button type="button" id="ob-skip">Skip</button>';
    document.body.appendChild(root);

    var index = 0;
    var track = root.querySelector('#onboard-track');
    var dots = root.querySelectorAll('.ob-dots button');
    var back = root.querySelector('#ob-back');
    var next = root.querySelector('#ob-next');

    function go(i) {
      index = Math.max(0, Math.min(CARDS.length - 1, i));
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      dots.forEach(function (dot, n) { dot.classList.toggle('on', n === index); });
      back.hidden = index === 0;
      next.textContent = index === CARDS.length - 1 ? 'Start putting' : 'Next';
    }

    function finish() {
      try { localStorage.setItem('puttguide.onboarded', '1'); } catch (e) {}
      document.documentElement.classList.remove('needs-onboarding');
      root.remove();
    }

    next.addEventListener('click', function () {
      if (index === CARDS.length - 1) finish();
      else go(index + 1);
    });
    back.addEventListener('click', function () { go(index - 1); });
    root.querySelector('#ob-skip').addEventListener('click', finish);
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () { go(+dot.dataset.i); });
    });

    var startX = 0, dx = 0, dragging = false;
    track.addEventListener('pointerdown', function (e) {
      dragging = true;
      startX = e.clientX;
      dx = 0;
      track.style.transition = 'none';
      try { track.setPointerCapture(e.pointerId); } catch (err) {}
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dx = e.clientX - startX;
      track.style.transform = 'translateX(calc(' + (-index * 100) + '% + ' + dx + 'px))';
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.style.transition = '';
      if (dx < -48) go(index + 1);
      else if (dx > 48) go(index - 1);
      else go(index);
      dx = 0;
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    go(0);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var had = !!navigator.serviceWorker.controller;
    try { if (had) sessionStorage.removeItem('pg-reloaded'); } catch (e) {}
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had) return;
      try {
        if (sessionStorage.getItem('pg-reloaded') === '1') return;
        sessionStorage.setItem('pg-reloaded', '1');
      } catch (e) { return; }
      location.reload();
    });
    navigator.serviceWorker.register('./sw.js?v=' + VERSION, { scope: './', updateViaCache: 'none' }).catch(function () {});
  }

  mountTabs();
  mountOnboarding();
  registerSW();
  window.PuttGuide = { version: VERSION };
})();
