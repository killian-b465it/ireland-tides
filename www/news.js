/**
 * Irish Fishing Hub — Live UK & Ireland Fishing News Module
 * Fetches auto-updated headlines from /api/news (Inland Fisheries Ireland,
 * Fishing in Ireland, IFSA, NCFFI, Angling Trust, Sea Angler, Total Fishing, Trout & Salmon)
 */

let allFishingNews = [];
let newsSourcesMeta = [];
let newsLastUpdated = null;
let currentNewsRegion = 'all';
let currentNewsSource = 'all';
let currentNewsSearch = '';
let isLoadingNews = false;

function getNewsApiEndpoint() {
  const host = window.location.hostname || '';
  const proto = window.location.protocol || '';
  // Use live production API when running inside Capacitor native shell or file://
  if (proto === 'capacitor:' || proto === 'file:' || host === 'localhost' && window.Capacitor) {
    return 'https://irishfishinghub.com/api/news';
  }
  return '/api/news';
}

function formatNewsRelativeDate(isoStr, ts) {
  const t = ts || Date.parse(isoStr);
  if (!t || Number.isNaN(t)) return '';
  const diffMin = Math.floor((Date.now() - t) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(t).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' });
}

function populateNewsSourcesUI() {
  const select = document.getElementById('news-source-select');
  const strip = document.getElementById('news-sources-strip');

  if (select && newsSourcesMeta.length > 0) {
    const prev = currentNewsSource;
    select.innerHTML = '<option value="all">All Sources (' + allFishingNews.length + ')</option>' +
      newsSourcesMeta
        .filter(s => s.count > 0)
        .map(s => `<option value="${s.id}">${s.region === 'IE' ? '🇮🇪' : '🇬🇧'} ${sanitizeHTML(s.shortName)} (${s.count})</option>`)
        .join('');
    select.value = prev;
  }

  if (strip && newsSourcesMeta.length > 0) {
    strip.innerHTML = newsSourcesMeta
      .filter(s => s.count > 0)
      .map(s => {
        const active = currentNewsSource === s.id;
        return `<button type="button" class="news-source-chip ${active ? 'active' : ''}" onclick="selectNewsSourceChip('${s.id}')">${s.region === 'IE' ? '🇮🇪' : '🇬🇧'} ${sanitizeHTML(s.shortName)} <span class="news-chip-count">${s.count}</span></button>`;
      }).join('');
  }
}

window.selectNewsSourceChip = (sourceId) => {
  currentNewsSource = currentNewsSource === sourceId ? 'all' : sourceId;
  const select = document.getElementById('news-source-select');
  if (select) select.value = currentNewsSource;
  populateNewsSourcesUI();
  renderFishingNews();
};

window.filterNewsRegion = (region) => {
  currentNewsRegion = region || 'all';
  ['btn-news-all', 'btn-news-ie', 'btn-news-uk'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const match = (id === 'btn-news-all' && currentNewsRegion === 'all') ||
                  (id === 'btn-news-ie' && currentNewsRegion === 'IE') ||
                  (id === 'btn-news-uk' && currentNewsRegion === 'UK');
    el.classList.toggle('active', match);
    el.classList.toggle('btn-outline', !match);
  });
  renderFishingNews();
};

window.handleNewsSourceChange = (val) => {
  currentNewsSource = val || 'all';
  populateNewsSourcesUI();
  renderFishingNews();
};

window.handleNewsSearch = (val) => {
  currentNewsSearch = (val || '').trim().toLowerCase();
  renderFishingNews();
};

window.resetNewsFilters = () => {
  currentNewsRegion = 'all';
  currentNewsSource = 'all';
  currentNewsSearch = '';
  const searchEl = document.getElementById('news-search-input');
  const selectEl = document.getElementById('news-source-select');
  if (searchEl) searchEl.value = '';
  if (selectEl) selectEl.value = 'all';
  filterNewsRegion('all');
  populateNewsSourcesUI();
};

window.renderFishingNews = () => {
  const grid = document.getElementById('news-grid');
  const metaEl = document.getElementById('news-results-meta');
  if (!grid) return;

  let filtered = [...allFishingNews];
  if (currentNewsRegion !== 'all') {
    filtered = filtered.filter(a => a.region === currentNewsRegion);
  }
  if (currentNewsSource !== 'all') {
    filtered = filtered.filter(a => a.sourceId === currentNewsSource);
  }
  if (currentNewsSearch) {
    const q = currentNewsSearch;
    filtered = filtered.filter(a =>
      (a.title && a.title.toLowerCase().includes(q)) ||
      (a.summary && a.summary.toLowerCase().includes(q)) ||
      (a.sourceName && a.sourceName.toLowerCase().includes(q))
    );
  }

  if (metaEl) {
    const updatedTxt = newsLastUpdated ? ` • Auto-synced ${formatNewsRelativeDate(newsLastUpdated)}` : '';
    metaEl.textContent = `Showing ${filtered.length} article${filtered.length === 1 ? '' : 's'}${updatedTxt}`;
  }

  if (filtered.length === 0) {
    if (isLoadingNews) {
      grid.innerHTML = `<div class="loading" style="grid-column:1/-1; padding:40px;"><div class="loading-spinner"></div><span>Fetching latest UK &amp; Ireland fishing news...</span></div>`;
      return;
    }
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:40px 20px; color:var(--text-muted);">
        <p style="margin-bottom:12px;">No news articles match your current filter.</p>
        <button type="button" class="btn btn-sm btn-outline" onclick="resetNewsFilters()">Reset Filters</button>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(art => {
    const regionLabel = art.region === 'IE' ? '🇮🇪 Ireland' : '🇬🇧 UK';
    const timeLabel = formatNewsRelativeDate(art.publishedAt, art.timestamp);
    const safeUrl = String(art.link || '').replace(/"/g, '&quot;');
    const safeImg = art.image ? String(art.image).replace(/"/g, '&quot;') : '';
    return `
      <article class="news-card">
        ${safeImg ? `
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="news-card-img-wrap">
            <img src="${safeImg}" alt="${sanitizeHTML(art.title)}" loading="lazy" onerror="this.parentElement.style.display='none'">
          </a>` : ''}
        <div class="news-card-body">
          <div class="news-card-badges">
            <span class="news-region-badge ${art.region === 'IE' ? 'ie' : 'uk'}">${regionLabel}</span>
            <span class="news-source-badge" title="Source: ${sanitizeHTML(art.sourceName)}">📰 ${sanitizeHTML(art.sourceName)}</span>
            <span class="news-date-label">${sanitizeHTML(timeLabel)}</span>
          </div>
          <h3 class="news-card-title">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${sanitizeHTML(art.title)}</a>
          </h3>
          <p class="news-card-summary">${sanitizeHTML(art.summary)}</p>
          <div class="news-card-footer">
            <span class="news-attribution">Source: <strong>${sanitizeHTML(art.sourceShort || art.sourceName)}</strong></span>
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline news-read-btn">Read Article ↗</a>
          </div>
        </div>
      </article>
    `;
  }).join('');
};

let newsAutoRefreshTimer = null;
let newsMetaTickTimer = null;

window.loadFishingNews = async (forceRefresh = false) => {
  if (isLoadingNews) return;

  // Hydrate instantly from cache on first open, but always background-refresh if > 2 min old
  if (!forceRefresh && allFishingNews.length === 0) {
    try {
      const cached = JSON.parse(localStorage.getItem('ifh_news_cache') || 'null');
      if (cached && Array.isArray(cached.articles) && cached.articles.length > 0) {
        allFishingNews = cached.articles;
        newsSourcesMeta = cached.sources || [];
        newsLastUpdated = cached.updatedAt || null;
        populateNewsSourcesUI();
        renderFishingNews();
        if (Date.now() - (cached.savedAt || 0) < 2 * 60 * 1000) {
          return;
        }
      }
    } catch (e) { /* ignore bad cache */ }
  }

  isLoadingNews = true;
  const refreshBtn = document.getElementById('btn-refresh-news');
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.textContent = '🔄 Refreshing...';
  }
  if (allFishingNews.length === 0) {
    renderFishingNews();
  }

  let fetchSucceeded = false;
  try {
    const endpoint = getNewsApiEndpoint() + (forceRefresh ? '?fresh=1&t=' + Date.now() : '');
    const res = await fetch(endpoint, {
      cache: forceRefresh ? 'no-store' : 'no-cache'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (Array.isArray(data.articles)) {
      allFishingNews = data.articles;
      newsSourcesMeta = data.sources || [];
      newsLastUpdated = data.updatedAt || new Date().toISOString();
      fetchSucceeded = true;
      try {
        localStorage.setItem('ifh_news_cache', JSON.stringify({
          articles: allFishingNews,
          sources: newsSourcesMeta,
          updatedAt: newsLastUpdated,
          savedAt: Date.now()
        }));
      } catch (e) { /* quota safe */ }
    }
  } catch (err) {
    console.warn('Failed to fetch fishing news:', err);
    if (allFishingNews.length === 0) {
      const grid = document.getElementById('news-grid');
      if (grid) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:40px 20px; color:var(--text-muted);">
          <p style="margin-bottom:12px;">Unable to load live fishing news right now. Please check your connection and try again.</p>
          <button type="button" class="btn btn-sm btn-primary" onclick="loadFishingNews(true)">🔄 Retry</button>
        </div>`;
      }
    }
  } finally {
    isLoadingNews = false;
    if (refreshBtn) {
      refreshBtn.disabled = false;
      if (forceRefresh && fetchSucceeded) {
        refreshBtn.textContent = '✅ Updated';
        setTimeout(() => {
          if (!isLoadingNews && refreshBtn) refreshBtn.textContent = '🔄 Refresh';
        }, 1800);
      } else {
        refreshBtn.textContent = '🔄 Refresh';
      }
    }
    populateNewsSourcesUI();
    renderFishingNews();
  }
};

function startNewsAutoRefresh() {
  if (!newsAutoRefreshTimer) {
    newsAutoRefreshTimer = setInterval(() => {
      const newsPage = document.getElementById('page-news');
      if (!document.hidden && newsPage && newsPage.style.display !== 'none') {
        loadFishingNews(true);
      }
    }, 5 * 60 * 1000);
  }
  if (!newsMetaTickTimer) {
    newsMetaTickTimer = setInterval(() => {
      const metaEl = document.getElementById('news-results-meta');
      const newsPage = document.getElementById('page-news');
      if (metaEl && newsLastUpdated && newsPage && newsPage.style.display !== 'none') {
        renderFishingNews();
      }
    }, 60 * 1000);
  }
}

// Hook into showPage so opening the Fishing News tab loads fresh headlines automatically
(function patchShowPageForNews() {
  const origShowPage = window.showPage;
  window.showPage = function (pageId, skipHistory) {
    if (origShowPage) origShowPage(pageId, skipHistory);
    if (pageId === 'news') {
      loadFishingNews(false);
      startNewsAutoRefresh();
    }
  };
})();
