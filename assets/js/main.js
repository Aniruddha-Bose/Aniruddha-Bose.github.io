// Shared behaviour for every page.

// Email links (footer and contact page) stay hidden until SHOW_EMAIL is true.
var SHOW_EMAIL = false;
var EMAIL = 'aniruddha.bose@example.com';

(function emailLinks() {
  if (!SHOW_EMAIL) return;
  document.querySelectorAll('[data-email]').forEach(function (a) {
    a.href = 'mailto:' + EMAIL;
    a.hidden = false;
  });
})();

// Pixel grid: --dpx is one device pixel, so pixel fonts and frames stay sharp.
// The <head> sets it first; zooming or moving to another screen changes it.
(function devicePixel() {
  var root = document.documentElement;
  var last = 0;
  function update() {
    var ratio = window.devicePixelRatio || 1;
    if (ratio !== last) root.style.setProperty('--dpx', 1 / ratio + 'px');
    last = ratio;
  }
  update();
  window.addEventListener('resize', update);
})();

// Opened from disk: point clean links (/about, /blog/x) at the actual files.
(function localLinks() {
  if (location.protocol !== 'file:') return;
  var script = document.currentScript;
  var match = script && script.src.match(/^(.*\/)assets\/js\/main\.js/);
  if (!match) return;
  var root = match[1]; // the site folder, e.g. file:///home/me/site/

  function toFile(href) {
    var parts = href.match(/^([^?#]*)(.*)$/);
    // Articles all render in blog/post.html.
    var article = parts[1].match(/^\/blog\/([\w-]+)$/);
    if (article) return root + 'blog/post.html?' + article[1] + parts[2].replace(/^\?/, '&');
    var path = parts[1].slice(1); // drop the leading /
    if (path === '' || /\/$/.test(path)) path += 'index.html';
    else if (!/\.[a-z0-9]+$/i.test(path)) path += '.html';
    return root + path + parts[2];
  }

  function fix(a) {
    var href = a.getAttribute('href');
    if (href && href.charAt(0) === '/' && href.charAt(1) !== '/') {
      a.setAttribute('href', toFile(href));
    }
  }

  function fixAll(node) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'A') fix(node);
    node.querySelectorAll('a[href^="/"]').forEach(fix);
  }

  fixAll(document.body);
  // Also links added later by other scripts.
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.type === 'attributes') fix(r.target);
      else r.addedNodes.forEach(fixAll);
    });
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href'],
  });
})();

// Solid navbar once scrolled.
(function navbarScroll() {
  var navbar = document.querySelector('.navbar');
  if (!navbar) return;
  function onScroll() {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }
  window.addEventListener('scroll', onScroll);
  onScroll();
})();

// Theme toggle. The initial theme is set by the inline script in each <head>.
(function themeToggle() {
  var button = document.querySelector('.theme-toggle');
  if (!button) return;
  var root = document.documentElement;

  function label() {
    var next = root.dataset.theme === 'light' ? 'dark' : 'light';
    button.setAttribute('aria-label', 'Switch to ' + next + ' mode');
    button.title = 'Switch to ' + next + ' mode';
  }

  button.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch (e) {}
    label();
  });
  label();
})();

(function mobileMenu() {
  var toggle = document.querySelector('.menu-toggle');
  var links = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  function close() {
    toggle.classList.remove('active');
    links.classList.remove('open');
  }

  toggle.addEventListener('click', function () {
    toggle.classList.toggle('active');
    links.classList.toggle('open');
  });

  // Close on link tap, outside tap or Escape.
  links.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', close);
  });
  document.addEventListener('click', function (e) {
    if (!links.contains(e.target) && !toggle.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
})();

// Contact form has no backend: just show the thank-you message.
(function contactForm() {
  var form = document.querySelector('.contact .form');
  if (!form) return;
  var success = form.querySelector('.success-message');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.reset();
    if (success) {
      success.hidden = false;
      window.setTimeout(function () {
        success.hidden = true;
      }, 5000);
    }
  });
})();

// Live project count; the number in the HTML is the fallback.
(function projectCount() {
  var targets = document.querySelectorAll('[data-project-count]');
  if (!targets.length || !window.fetch) return;

  fetch('projects.html')
    .then(function (res) {
      return res.ok ? res.text() : Promise.reject();
    })
    .then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var count = doc.querySelectorAll('.project-card').length;
      if (!count) return;
      targets.forEach(function (el) {
        el.textContent = count;
      });
    })
    .catch(function () {});
})();

(function currentYear() {
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = year;
  });
})();
