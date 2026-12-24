// Blog hub: renders the article cards with search, filter and sort.

// Filter pills; a section shows once an article uses it.
var TOPICS = ['All', 'Science', 'Tech', 'Projects', 'Stories'];

// For articles with no image.
var PLACEHOLDER_SVG =
  '<span class="pi pi-globe" aria-hidden="true"></span>';

var PLACEHOLDER_ICONS = {
  gamepad:
    '<span class="pi pi-gamepad" aria-hidden="true"></span>',
};

var CALENDAR_SVG =
  '<span class="pi pi-calendar" aria-hidden="true"></span>';
var CLOCK_SVG =
  '<span class="pi pi-clock" aria-hidden="true"></span>';

// ?tag=Python (from an article's tag links) filters to that tag.
var state = {
  topic: 'All',
  query: '',
  sort: 'newest',
  tag: new URLSearchParams(location.search).get('tag') || '',
};

// YYYY-MM-DD dates sort correctly as strings.
function sortArticles(list) {
  var sorted = list.slice();
  sorted.sort(function (a, b) {
    switch (state.sort) {
      case 'oldest':
        return a.published < b.published ? -1 : a.published > b.published ? 1 : 0;
      case 'az':
        return a.title.localeCompare(b.title);
      case 'za':
        return b.title.localeCompare(a.title);
      case 'newest':
      default:
        return a.published < b.published ? 1 : a.published > b.published ? -1 : 0;
    }
  });
  return sorted;
}

function escapeHtml(text) {
  var div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function matchesFilters(article) {
  if (state.topic !== 'All' && article.section !== state.topic) return false;
  if (state.tag && article.tags.indexOf(state.tag) === -1) return false;
  var q = state.query.trim().toLowerCase();
  if (q) {
    var haystack = (
      article.title +
      ' ' +
      article.excerpt +
      ' ' +
      article.category +
      ' ' +
      article.tags.join(' ')
    ).toLowerCase();
    if (haystack.indexOf(q) === -1) return false;
  }
  return true;
}

function cardHtml(article) {
  var tags = article.tags
    .map(function (t) {
      return '<span class="card-tag">' + escapeHtml(t) + '</span>';
    })
    .join('');

  var media = article.image
    ? '<img src="' + encodeURI(article.image) + '"' +
      (article.imageClass ? ' class="' + escapeHtml(article.imageClass) + '"' : '') +
      ' alt="' + escapeHtml(article.title) + '" loading="lazy" />'
    : '<div class="card-placeholder">' + (PLACEHOLDER_ICONS[article.icon] || PLACEHOLDER_SVG) + '</div>';

  return (
    '<a class="post-card" href="' + encodeURI(articleUrl(article)) + '">' +
    '<div class="card-image">' +
    media +
    '<span class="card-kicker">' + escapeHtml(article.category) + '</span>' +
    '</div>' +
    '<div class="card-body">' +
    '<h3 class="card-title">' + escapeHtml(article.title) + '</h3>' +
    '<p class="card-excerpt">' + escapeHtml(article.excerpt) + '</p>' +
    '<div class="card-tags">' + tags + '</div>' +
    '<div class="card-meta">' +
    '<span>' + CALENDAR_SVG + escapeHtml(article.date) + '</span>' +
    '<span>' + CLOCK_SVG + escapeHtml(article.readTime) + '</span>' +
    '</div>' +
    '</div>' +
    '</a>'
  );
}

function render() {
  var grid = document.getElementById('post-grid');
  var count = document.getElementById('result-count');
  var matches = sortArticles(ARTICLES.filter(matchesFilters));

  if (matches.length === 0) {
    grid.innerHTML = '<p class="no-results">No articles found. Try a different search or topic.</p>';
  } else {
    grid.innerHTML = matches.map(cardHtml).join('');
  }

  var word = matches.length === 1 ? 'article' : 'articles';
  count.textContent = matches.length + ' ' + word + ' found';
  renderTagFilter();
}

function renderTagFilter() {
  var box = document.getElementById('tag-filter');
  if (!box) return;
  box.hidden = !state.tag;
  if (!state.tag) return;
  box.innerHTML =
    'Tagged <span class="tag-filter-name">' + escapeHtml(state.tag) + '</span>' +
    '<button type="button" class="tag-filter-clear" aria-label="Show all tags">&times;</button>';
  box.querySelector('button').addEventListener('click', function () {
    state.tag = '';
    try {
      history.replaceState(null, '', location.pathname);
    } catch (e) {}
    render();
  });
}

function buildFilters() {
  var container = document.getElementById('blog-filters');
  var used = TOPICS.filter(function (topic) {
    return (
      topic === 'All' ||
      ARTICLES.some(function (a) {
        return a.section === topic;
      })
    );
  });
  container.innerHTML = used.map(function (topic) {
    var active = topic === state.topic ? ' active' : '';
    return (
      '<button type="button" class="filter-pill' + active + '" data-topic="' +
      escapeHtml(topic) + '">' + escapeHtml(topic) + '</button>'
    );
  }).join('');

  container.querySelectorAll('.filter-pill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      state.topic = pill.getAttribute('data-topic');
      container.querySelectorAll('.filter-pill').forEach(function (p) {
        p.classList.toggle('active', p === pill);
      });
      render();
    });
  });
}

(function init() {
  buildFilters();
  var search = document.getElementById('blog-search');
  if (search) {
    search.addEventListener('input', function () {
      state.query = search.value;
      render();
    });
  }
  var sort = document.getElementById('blog-sort');
  if (sort) {
    sort.value = state.sort;
    sort.addEventListener('change', function () {
      state.sort = sort.value;
      render();
    });
  }
  render();
})();
