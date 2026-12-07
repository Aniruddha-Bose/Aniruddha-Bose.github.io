// Shared behaviour for all pages — no framework, no build step.

// Browsing from disk: the site links with clean paths (/about, /blog/noteable), which
// only work on a web server. When a page is opened as a file, point every such link at
// the matching .html file instead. Does nothing on the live site.
(function localLinks() {
  if (location.protocol !== 'file:') return;
  var script = document.currentScript;
  var match = script && script.src.match(/^(.*\/)assets\/js\/main\.js/);
  if (!match) return;
  var root = match[1]; // the site folder, e.g. file:///home/me/site/

  function toFile(href) {
    var parts = href.match(/^([^?#]*)(.*)$/);
    // Articles have no file of their own: they all render in blog/post.html.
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
  // Links added or changed later (blog cards, the home page's Latest cards).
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

// Navbar: add a solid background once the page is scrolled.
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

// Light/dark theme toggle. The <head> of each page sets data-theme before the page
// paints (saved choice, else the device setting); this just flips it and remembers.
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

// Mobile menu toggle.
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

  // Close the menu when a link is tapped, on a tap outside it, or on Escape.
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

// Contact form: show a friendly success message (no backend).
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

// Project counter: count the cards on the Projects page so the number never goes stale.
// The number written in the HTML is the fallback (e.g. when opened from disk, where fetch is blocked).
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

// Stamp the current year into any [data-year] element.
(function currentYear() {
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = year;
  });
})();
