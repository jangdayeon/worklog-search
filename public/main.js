const form = document.querySelector('#entry-form');
const statusEl = document.querySelector('#save-status');
const tagPool = document.querySelector('#tag-pool');
const addTagBtn = document.querySelector('#add-tag');
const newTagInput = document.querySelector('#new-tag');
const searchForm = document.querySelector('#search-form');
const searchQInput = document.querySelector('#search-q');
const searchTagsPool = document.querySelector('#search-tags');
const resultsEl = document.querySelector('#results');

const md = window.markdownit({
  html: false,
  linkify: true,
  highlight(str, lang) {
    if (lang && window.hljs.getLanguage(lang)) {
      const highlighted = window.hljs.highlight(str, { language: lang }).value;
      return `<pre><code class="hljs language-${lang}">${highlighted}</code></pre>`;
    }
    const fallback = window.hljs.highlightAuto(str).value;
    return `<pre><code class="hljs">${fallback}</code></pre>`;
  },
});

let tags = [];
let searchDebounceTimer;

const uniq = (arr) => [...new Set(arr.map((x) => x.trim()).filter(Boolean))];

const getCheckedTags = (root) => {
  return Array.from(root.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value);
};

const renderTagPool = (root, selected = []) => {
  root.innerHTML = '';
  tags.forEach((tag) => {
    const chip = document.createElement('label');
    chip.className = 'tag-chip';
    chip.innerHTML = `<input type="checkbox" value="${tag}" ${selected.includes(tag) ? 'checked' : ''} /> ${tag}`;
    root.appendChild(chip);
  });
};

const fetchTags = async () => {
  try {
    const res = await fetch('/api/tags');
    if (!res.ok) return;
    const data = await res.json();
    tags = uniq(data.tags || []);
    renderTagPool(tagPool);
    renderTagPool(searchTagsPool);
  } catch {
    // Meili disconnected or first boot; keep empty tags
  }
};

addTagBtn.addEventListener('click', () => {
  const tag = newTagInput.value.trim();
  if (!tag) return;
  tags = uniq([...tags, tag]);
  renderTagPool(tagPool, [...getCheckedTags(tagPool), tag]);
  renderTagPool(searchTagsPool, getCheckedTags(searchTagsPool));
  newTagInput.value = '';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    title: document.querySelector('#title').value,
    link: document.querySelector('#link').value,
    content: document.querySelector('#content').value,
    tags: getCheckedTags(tagPool),
  };

  statusEl.textContent = '저장 중...';

  const res = await fetch('/api/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json();

  if (!res.ok) {
    statusEl.textContent = data.message || '저장 실패';
    return;
  }

  statusEl.textContent = `저장 완료: ${new Date(data.createdAt).toLocaleString()}`;
  form.reset();
  renderTagPool(tagPool, []);
  await fetchTags();
  await runSearch();
});

const renderResults = (hits) => {
  if (!hits.length) {
    resultsEl.innerHTML = '<p class="status">검색 결과가 없습니다.</p>';
    return;
  }

  resultsEl.innerHTML = hits
    .map((item) => {
      const rendered = md.render(item.content || '');
      const tagView = (item.tags || []).map((tag) => `<span class="tag-chip">${tag}</span>`).join(' ');
      const linkView = item.link
        ? `<p class="result-link"><a href="${item.link}" target="_blank" rel="noopener noreferrer">${item.link}</a></p>`
        : '';

      return `
      <article class="result-card">
        <div class="result-head">
          <h3 class="result-title">${item.title}</h3>
          <span class="result-date">${new Date(item.createdAt).toLocaleString()}</span>
        </div>
        ${linkView}
        <div class="tag-pool">${tagView}</div>
        <div class="result-body">${rendered}</div>
      </article>`;
    })
    .join('');

  document.querySelectorAll('pre code').forEach((block) => window.hljs.highlightElement(block));
};

const runSearch = async () => {
  const q = searchQInput.value.trim();
  const selected = getCheckedTags(searchTagsPool);
  const query = new URLSearchParams({ q, tags: selected.join(',') });
  const res = await fetch(`/api/search?${query.toString()}`);
  const data = await res.json();
  renderResults(data.hits || []);
};

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await runSearch();
});

searchQInput.addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(async () => {
    await runSearch();
  }, 220);
});

searchTagsPool.addEventListener('change', async () => {
  await runSearch();
});

await fetchTags();
await runSearch();
