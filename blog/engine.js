// Blog engine: one page for every article, built from each post's formatted text.
//
// There are no per-article HTML files. Two host pages run the engine:
//   404.html        on the live site. /blog/<slug> has no file, so GitHub Pages serves
//                   404.html, and the engine renders the article in place (the clean
//                   URL stays in the address bar). Any other address stays a 404.
//   blog/post.html  when the site is opened from disk, as post.html?<slug>
//                   (main.js points /blog/<slug> links there).
//
// Each host loads ../assets/js/articles.js (title, date, read time, tags) and this
// file, then calls Blog.route(), which loads posts/<slug>.js. That file calls
// Blog.post('<slug>', String.raw`...text...`) to render the page, and then the engine
// starts ../assets/js/main.js (navbar, theme, links).
//
// The text format is Markdown plus a few blocks for the site's article components.
// See docs/aniruddha-science-blog/article-checklist.md for the full guide.

var Blog = (function () {
  'use strict';

  // Where this file was loaded from (…/blog/engine.js?v=…): post files and main.js
  // are found relative to it, with the same ?v= version tag.
  var SELF = document.currentScript ? document.currentScript.src : '';
  var BASE = SELF.replace(/engine\.js.*$/, '');
  var VERSION = (SELF.match(/\?.*$/) || [''])[0];

  /* ---------- helpers ---------- */

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Attributes written as {.class #id key=value key="a value"} after a line.
  function parseAttrs(src) {
    var out = { classes: [], attrs: [] };
    var re = /\.([\w-]+)|#([\w-]+)|([\w-]+)=("[^"]*"|\S+)/g;
    var m;
    while ((m = re.exec(src))) {
      if (m[1]) out.classes.push(m[1]);
      else if (m[2]) out.attrs.push(['id', m[2]]);
      else out.attrs.push([m[3], m[4].replace(/^"|"$/g, '')]);
    }
    return out;
  }

  function attrString(a) {
    var s = '';
    if (a.classes.length) s += ' class="' + a.classes.join(' ') + '"';
    a.attrs.forEach(function (kv) {
      s += ' ' + kv[0] + '="' + escapeHtml(kv[1]) + '"';
    });
    return s;
  }

  // Split a trailing {…} attribute block off a line.
  function splitAttrs(line) {
    var m = line.match(/^(.*?)\s*\{([^{}]*)\}\s*$/);
    if (m && /^\s*(\.|#|[\w-]+=)/.test(m[2])) return [m[1], parseAttrs(m[2])];
    return [line, parseAttrs('')];
  }

  /* ---------- inline formatting ---------- */

  // **bold**, *italic*, `code`, [text](url), and raw inline HTML / entities as-is.
  // A backslash escapes a character that would otherwise be formatting: \* \[ \`
  function inline(text) {
    var slots = [];
    function hold(html) {
      slots.push(html);
      return '\u0000' + (slots.length - 1) + '\u0000';
    }
    text = text.replace(/\\([\\`*_\[\]{}()#|^>~-])/g, function (_, c) {
      return hold(c);
    });
    text = text.replace(/`([^`]+)`/g, function (_, code) {
      return hold('<code>' + escapeHtml(code) + '</code>');
    });
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, href) {
      return hold(link(href, inline(label)));
    });
    text = text.replace(/(^|[^\w*])\*\*(?=\S)([\s\S]*?\S)\*\*(?![\w*])/g, '$1<strong>$2</strong>');
    text = text.replace(/(^|[^\w*])\*(?=[^\s*])([\s\S]*?[^\s*])\*(?![\w*])/g, '$1<em>$2</em>');
    return text.replace(/\u0000(\d+)\u0000/g, function (_, i) {
      return slots[+i];
    });
  }

  // Links to other sites open in a new tab.
  function link(href, html, cls) {
    var external = /^https?:/.test(href);
    return (
      '<a href="' + escapeHtml(href) + '"' +
      (cls ? ' class="' + cls + '"' : '') +
      (external ? ' target="_blank" rel="noopener noreferrer"' : '') +
      '>' + html + '</a>'
    );
  }

  /* ---------- images ---------- */

  var IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*(\{[^{}]*\})?\s*$/;

  function image(line, extra) {
    var m = line.match(IMAGE);
    var a = parseAttrs(m[3] ? m[3].slice(1, -1) : '');
    var lazy = extra !== 'eager' && !a.attrs.some(function (kv) { return kv[0] === 'loading'; });
    return (
      '<img' + (a.classes.length ? ' class="' + a.classes.join(' ') + '"' : '') +
      ' src="' + escapeHtml(m[2]) + '" alt="' + escapeHtml(m[1]) + '"' +
      a.attrs.map(function (kv) { return ' ' + kv[0] + '="' + escapeHtml(kv[1]) + '"'; }).join('') +
      (lazy ? ' loading="lazy"' : '') + ' />'
    );
  }

  /* ---------- blocks ---------- */

  var BLOCK_TAGS = /^<\/?(div|figure|section|ol|ul|dl|table|iframe|p|pre|blockquote|svg|aside|details|video|audio|h[1-6]|hr|br)\b/i;

  // Render a list of lines into HTML.
  function blocks(lines) {
    var html = [];
    var i = 0;

    function para(buf) {
      if (!buf.length) return;
      var text = buf.join('\n');
      var parts = splitAttrs(text);
      html.push('<p' + attrString(parts[1]) + '>' + inline(parts[0]) + '</p>');
    }

    while (i < lines.length) {
      var line = lines[i];
      var t = line.trim();

      if (!t) { i++; continue; }

      // Fenced code: ``` or ~~~
      var fence = t.match(/^(```|~~~)/);
      if (fence) {
        var code = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf(fence[1]) !== 0) code.push(lines[i++]);
        i++;
        html.push('<pre><code>' + escapeHtml(code.join('\n')) + '</code></pre>');
        continue;
      }

      // Component block: :::name args … :::  (blocks can nest)
      var comp = t.match(/^:::\s*([\w-]+)\s*(.*)$/);
      if (comp) {
        var inner = [];
        var depth = 1;
        i++;
        while (i < lines.length) {
          var lt = lines[i].trim();
          if (/^:::\s*[\w-]+/.test(lt)) depth++;
          else if (lt === ':::' && --depth === 0) break;
          inner.push(lines[i++]);
        }
        i++;
        var render = COMPONENTS[comp[1]];
        if (!render) throw new Error('Unknown block :::' + comp[1]);
        html.push(render(inner, comp[2].trim()));
        continue;
      }

      // Raw HTML block: runs to the next blank line.
      if (BLOCK_TAGS.test(t)) {
        var raw = [];
        while (i < lines.length && lines[i].trim()) raw.push(lines[i++]);
        html.push(raw.join('\n'));
        continue;
      }

      // #### small section label, ## / ### headings
      var h = t.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var hp = splitAttrs(h[2]);
        if (h[1].length === 4) {
          hp[1].classes.unshift('sec-label');
          html.push('<span' + attrString(hp[1]) + '>' + inline(hp[0]) + '</span>');
        } else {
          var tag = 'h' + h[1].length;
          html.push('<' + tag + attrString(hp[1]) + '>' + inline(hp[0]) + '</' + tag + '>');
        }
        i++;
        continue;
      }

      // Image, optionally followed by "^ caption" lines (then it becomes a figure).
      if (IMAGE.test(t)) {
        var img = t;
        var cap = [];
        i++;
        while (i < lines.length && /^\^\s?/.test(lines[i].trim())) cap.push(lines[i++].trim().replace(/^\^\s?/, ''));
        if (cap.length) {
          html.push('<figure class="figure">' + image(img) +
            '<figcaption class="panel-credit">' + inline(cap.join('\n')) + '</figcaption></figure>');
        } else {
          html.push(image(img, 'eager'));
        }
        continue;
      }

      // Table: | a | b | with a |---| line under the header.
      if (t.charAt(0) === '|' && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim())) {
        var rows = [];
        while (i < lines.length && lines[i].trim().charAt(0) === '|') rows.push(lines[i++].trim());
        html.push(table(rows));
        continue;
      }

      // Lists
      if (/^([-*]|\d+\.)\s+/.test(t)) {
        var ordered = /^\d+\./.test(t);
        var items = [];
        while (i < lines.length) {
          var l = lines[i];
          var lm = l.trim().match(/^([-*]|\d+\.)\s+(.*)$/);
          if (lm && /^\d+\./.test(lm[1]) === ordered) items.push(lm[2]);
          else if (l.trim() && /^\s+/.test(l) && items.length) items[items.length - 1] += '\n' + l.trim();
          else break;
          i++;
        }
        var tagName = ordered ? 'ol' : 'ul';
        html.push('<' + tagName + '>' + items.map(function (it) {
          return '<li>' + inline(it) + '</li>';
        }).join('') + '</' + tagName + '>');
        continue;
      }

      // Quote; a last line starting with "— " is who said it.
      if (t.charAt(0) === '>') {
        var q = [];
        while (i < lines.length && lines[i].trim().charAt(0) === '>') q.push(lines[i++].trim().replace(/^>\s?/, ''));
        var cite = /^(—|--)\s/.test(q[q.length - 1]) ? q.pop().replace(/^(—|--)\s+/, '') : null;
        html.push('<blockquote>' + inline(q.join('\n')) + (cite ? '\n<cite>' + inline(cite) + '</cite>' : '') + '</blockquote>');
        continue;
      }

      // Buttons: "=> [Label](url)" lines. The first is the main button.
      if (/^=>\s/.test(t)) {
        var btns = [];
        while (i < lines.length && /^=>\s/.test(lines[i].trim())) {
          var bm = lines[i++].trim().match(/^=>\s+\[([^\]]+)\]\(([^)\s]+)\)/);
          btns.push(link(bm[2], inline(bm[1]), btns.length ? 'btn-outline' : 'cta-button'));
        }
        html.push('<div class="cta-btns">' + btns.join('') + '</div>');
        continue;
      }

      // Paragraph: runs to the next blank line or block.
      var buf = [];
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i].trim())) buf.push(lines[i++]);
      para(buf);
    }
    return html.join('\n');
  }

  function startsBlock(t) {
    return /^(```|~~~|:::|#{1,6}\s|\||=>\s|>)/.test(t) || IMAGE.test(t) || /^([-*]|\d+\.)\s+/.test(t) || BLOCK_TAGS.test(t);
  }

  function table(rows) {
    function cells(row) {
      return row.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); });
    }
    var head = cells(rows[0]);
    var body = rows.slice(2).map(cells);
    return (
      '<div class="table-wrap"><table><thead><tr>' +
      head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      body.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>'
    );
  }

  /* ---------- components (:::name) ---------- */

  function nonEmpty(lines) {
    return lines.map(function (l) { return l.trim(); }).filter(Boolean);
  }

  var COMPONENTS = {
    // :::stats  — one "value | label" per line
    stats: function (lines) {
      return '<div class="stats-strip">' + nonEmpty(lines).map(function (l) {
        var p = l.split('|');
        return '<div class="stat"><span class="val">' + inline(p[0].trim()) +
          '</span><span class="lbl">' + inline(p.slice(1).join('|').trim()) + '</span></div>';
      }).join('') + '</div>';
    },

    // :::panel [reverse] — an image (+ "^ credit") beside text
    panel: function (lines, args) {
      var rest = [];
      var img = null;
      var credit = [];
      lines.forEach(function (l) {
        var t = l.trim();
        if (!img && IMAGE.test(t)) img = t;
        else if (img && !rest.length && /^\^\s?/.test(t)) credit.push(t.replace(/^\^\s?/, ''));
        else if (img || t) rest.push(l);
      });
      return '<div class="panel' + (args ? ' ' + args : '') + '"><div class="panel-media">' +
        (img ? image(img) : '') +
        (credit.length ? '<div class="panel-credit">' + inline(credit.join('\n')) + '</div>' : '') +
        '</div><div class="panel-text">' + blocks(rest) + '</div></div>';
    },

    // :::callout Label
    callout: function (lines, label) {
      return '<div class="callout">' +
        (label ? '<div class="callout-lbl">' + inline(label) + '</div>' : '') +
        blocks(lines) + '</div>';
    },

    // :::flow Description — "- step" lines, drawn as a chain of steps
    flow: function (lines, label) {
      return '<ol class="flow"' + (label ? ' aria-label="' + escapeHtml(label) + '"' : '') + '>' +
        nonEmpty(lines).map(function (l) {
          return '<li>' + inline(l.replace(/^([-*]|\d+\.)\s+/, '')) + '</li>';
        }).join('') + '</ol>';
    },

    // :::snapshot — "Key: value" lines
    snapshot: function (lines) {
      return '<dl class="snapshot">' + nonEmpty(lines).map(function (l) {
        var k = l.indexOf(':');
        return '<div><dt>' + inline(l.slice(0, k).trim()) + '</dt><dd>' + inline(l.slice(k + 1).trim()) + '</dd></div>';
      }).join('') + '</dl>';
    },

    // :::cta Eyebrow — the closing call-to-action box
    cta: function (lines, eyebrow) {
      return '<div class="cta">' +
        (eyebrow ? '<div class="cta-eye">' + inline(eyebrow) + '</div>' : '') +
        blocks(lines) + '</div>';
    },

    // :::intel Kicker — "## Heading", then cards: "### Title", "badge: …", "- facts"
    intel: function (lines, kicker) {
      var heading = '';
      var cards = [];
      lines.forEach(function (l) {
        var t = l.trim();
        var m;
        if ((m = t.match(/^##\s+(.*)$/))) heading = m[1];
        else if ((m = t.match(/^###\s+(.*)$/))) cards.push({ title: m[1], badge: '', facts: [] });
        else if ((m = t.match(/^badge:\s*(.*)$/i)) && cards.length) cards[cards.length - 1].badge = m[1];
        else if ((m = t.match(/^[-*]\s+(.*)$/)) && cards.length) cards[cards.length - 1].facts.push(m[1]);
      });
      return '<section class="intel">' +
        (kicker ? '<span class="sec-label">' + inline(kicker) + '</span>' : '') +
        (heading ? '<h2>' + inline(heading) + '</h2>' : '') +
        '<div class="intel-grid">' + cards.map(function (c) {
          return '<div class="intel-card"><div class="intel-head">' +
            (c.badge ? '<div class="intel-badge">' + inline(c.badge) + '</div>' : '') +
            '<div class="intel-title">' + inline(c.title) + '</div></div><ul>' +
            c.facts.map(function (f) { return '<li>' + inline(f) + '</li>'; }).join('') +
            '</ul></div>';
        }).join('') + '</div></section>';
    },
  };

  /* ---------- page shell ---------- */

  var NAV =
    '<nav class="navbar"><div class="nav-container">' +
    '<a href="/" class="logo">Aniruddha Bose</a>' +
    '<button class="menu-toggle" aria-label="Toggle menu"><span class="bar"></span><span class="bar"></span><span class="bar"></span></button>' +
    '<ul class="nav-links">' +
    '<li><a href="/">Home</a></li><li><a href="/about">About</a></li><li><a href="/skills">Skills</a></li>' +
    '<li><a href="/projects">Projects</a></li><li><a href="/blog/" class="active">Blog</a></li>' +
    '<li><a href="/hobbies">Hobbies</a></li><li><a href="/competitions">Competitions</a></li><li><a href="/contact">Contact</a></li>' +
    '</ul>' +
    '<button class="theme-toggle" type="button" aria-label="Switch to light mode">' +
    '<span class="ms icon-sun" aria-hidden="true">light_mode</span><span class="ms icon-moon" aria-hidden="true">dark_mode</span>' +
    '</button></div></nav>';

  var FOOTER =
    '<footer class="footer"><div class="container"><div class="content">' +
    '<div class="branding"><h3 class="name">Aniruddha Bose</h3></div>' +
    '<div class="social-links">' +
    '<a href="https://github.com/Aniruddha-Bose" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="GitHub">' +
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>' +
    '</a>' +
    '<a href="mailto:aniruddha.bose@example.com" class="social-link" aria-label="Email"><span class="ms" aria-hidden="true">mail</span></a>' +
    '</div></div><div class="divider"></div>' +
    '<div class="copyright"><p>&copy; <span data-year></span> Aniruddha Bose. All rights reserved.</p>' +
    '<p class="made-with">Made with <span class="heart"><span class="ms fill" aria-hidden="true">favorite</span></span> and code</p>' +
    '</div></div></footer>';

  // "---" front matter at the top of a post: "key: value" lines.
  function frontMatter(text) {
    var meta = {};
    var m = text.match(/^\s*---\s*\n([\s\S]*?)\n---\s*\n/);
    if (!m) return [meta, text];
    m[1].split('\n').forEach(function (l) {
      var k = l.indexOf(':');
      if (k > 0) meta[l.slice(0, k).trim()] = l.slice(k + 1).trim();
    });
    return [meta, text.slice(m[0].length)];
  }

  function find(slug) {
    return (window.ARTICLES || []).filter(function (a) {
      return a.url === slug + '.html';
    })[0];
  }

  // Which article this address is for: post.html?<slug>, or /blog/<slug> on the live site.
  function currentSlug() {
    var q = location.search.replace(/^\?/, '').split('&')[0];
    if (q) return decodeURIComponent(q);
    var m = location.pathname.match(/\/blog\/([\w-]+?)(?:\.html)?\/?$/);
    return m && ['post', 'index', '404'].indexOf(m[1]) === -1 ? m[1] : '';
  }

  var wanted = '';

  function route() {
    var slug = currentSlug();
    var info = slug && find(slug);
    if (!info) return notFound();
    // An article with its own page (the Elarion book reader) just goes there.
    if (info.standalone) {
      location.replace(new URL(info.url, BASE).href);
      return;
    }
    wanted = slug;
    var s = document.createElement('script');
    s.src = BASE + 'posts/' + slug + '.js' + VERSION;
    s.onerror = notFound;
    document.body.appendChild(s);
  }

  function notFound() {
    // On 404.html the not-found page is already there; on post.html, draw one.
    if (!document.querySelector('.not-found')) {
      document.title = 'Article Not Found | Aniruddha Bose';
      document.body.innerHTML =
        NAV +
        '<main class="page"><section class="not-found"><div class="container">' +
        '<p class="code">404</p><h1 class="title">Article not found</h1>' +
        '<p class="text">There isn&rsquo;t an article at this address.</p>' +
        '<a href="/blog/" class="home-button">&larr; Back to the blog</a>' +
        '</div></section></main>' +
        FOOTER;
    }
    finish();
  }

  var finished = false;

  // Show the page and start the shared page script (navbar, theme toggle, links).
  function finish() {
    if (finished) return;
    finished = true;
    document.documentElement.classList.remove('routing');
    var s = document.createElement('script');
    s.src = new URL('../assets/js/main.js' + VERSION, BASE).href;
    document.body.appendChild(s);
  }

  function post(slug, text) {
    if (slug !== wanted) return;
    // In String.raw`…`, a backtick is written \` (and ${ as \${).
    text = text.replace(/\\`/g, '`').replace(/\\\$\{/g, '${').replace(/\r\n?/g, '\n');
    var fm = frontMatter(text);
    var meta = fm[0];
    var info = find(slug) || {};

    var title = meta.title || info.title || '';
    var date = meta.date || info.date || '';
    var readTime = meta.readTime || info.readTime || '';
    var tags = meta.tags ? meta.tags.split(',').map(function (s) { return s.trim(); }) : info.tags || [];

    if (title) document.title = title.replace(/<[^>]+>/g, '') + ' | Aniruddha Bose';
    var description = meta.description || info.excerpt;
    var descTag = document.querySelector('meta[name="description"]');
    if (description && descTag) descTag.setAttribute('content', description);

    var header =
      '<header class="header"><div class="meta">' +
      (date ? '<span>' + escapeHtml(date) + '</span>' : '') +
      (date && readTime ? '<span class="dot">&bull;</span>' : '') +
      (readTime ? '<span>' + escapeHtml(readTime) + '</span>' : '') +
      '</div><h1 class="post-title">' + inline(title) + '</h1>' +
      (meta.subtitle ? '<p class="post-subtitle">' + inline(meta.subtitle) + '</p>' : '') +
      (tags.length ? '<div class="tags">' + tags.map(function (t) {
        return '<span class="tag">' + escapeHtml(t) + '</span>';
      }).join('') + '</div>' : '') +
      '</header>';

    document.body.innerHTML =
      NAV +
      '<main><section class="blog-post"><article class="container">' +
      '<a href="/blog/" class="back-link">&larr; Back to Blog</a>' +
      header +
      '<div class="body">' + blocks(fm[1].split('\n')) + '</div>' +
      '</article></section></main>' +
      FOOTER;
    window.scrollTo(0, 0);
    finish();
  }

  return { route: route, post: post, render: blocks, inline: inline };
})();
