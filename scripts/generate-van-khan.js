/**
 * Pre-renders the Văn khấn page (van-khan.html) from data/van-khan.json, so every prayer is
 * plain HTML for readers without JS and for search engines. js/van-khan.js only adds the
 * filter, search, copy/share, text size and the "today" suggestion.
 *
 * data/van-khan.json is a byte copy of api-v2 `van-khan` (the file both apps read): edit the
 * prayers there, copy the file here, then run `npm run generate-van-khan`.
 *
 * Rewrites only the blocks between the VAN_KHAN markers; the rest of the page is hand-written.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'van-khan.json');
const PAGE_FILE = path.join(ROOT, 'van-khan.html');
const PAGE_URL = 'https://saptet.vn/van-khan';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** "Tín chủ con là: …" → the blank the reader fills in is marked. */
function renderLine(text) {
  return escapeHtml(text).replace(/…/g, '<span class="vk-blank" title="Điền vào chỗ trống">…</span>');
}

function groupsOf(items) {
  const groups = [];
  items.forEach((item) => {
    let group = groups.find((entry) => entry.name === item.group);
    if (!group) {
      group = { name: item.group, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  });
  return groups;
}

function renderToc(items) {
  const lines = ['<nav class="vk-toc" id="vk-toc" aria-label="Danh sách bài văn khấn">'];
  groupsOf(items).forEach((group) => {
    lines.push(`  <section class="vk-toc-group" data-group="${escapeHtml(group.name)}">`);
    lines.push(`    <h2>${escapeHtml(group.name)}</h2>`);
    lines.push('    <ul>');
    group.items.forEach((item) => {
      lines.push(`      <li data-id="${escapeHtml(item.id)}"><a href="#${escapeHtml(item.id)}">${escapeHtml(item.title)}</a></li>`);
    });
    lines.push('    </ul>');
    lines.push('  </section>');
  });
  lines.push('</nav>');
  return lines.join('\n');
}

function renderItem(item) {
  const lines = [
    `<article class="vk-card" id="${escapeHtml(item.id)}" data-group="${escapeHtml(item.group)}">`,
    '  <header class="vk-card-head">',
    `    <span class="vk-group-label">${escapeHtml(item.group)}</span>`,
    `    <h2>${escapeHtml(item.title)}</h2>`,
    `    <p class="vk-summary">${escapeHtml(item.summary)}</p>`,
    '  </header>',
  ];
  if (item.offerings && item.offerings.length) {
    lines.push('  <section class="vk-offerings">');
    lines.push('    <h3>Sắm lễ</h3>');
    lines.push('    <ul>');
    item.offerings.forEach((offering) => lines.push(`      <li>${escapeHtml(offering)}</li>`));
    lines.push('    </ul>');
    lines.push('  </section>');
  }
  lines.push('  <div class="vk-text">');
  item.paragraphs.forEach((paragraph) => lines.push(`    <p>${renderLine(paragraph)}</p>`));
  lines.push('  </div>');
  if (item.source && item.source.trim()) {
    lines.push(`  <p class="vk-source">Nguồn: ${escapeHtml(item.source)}</p>`);
  }
  lines.push('  <div class="vk-actions">');
  lines.push('    <button type="button" class="vk-btn" data-vk-copy><i data-lucide="copy" aria-hidden="true"></i><span>Sao chép</span></button>');
  lines.push('    <button type="button" class="vk-btn" data-vk-share><i data-lucide="share-2" aria-hidden="true"></i><span>Chia sẻ</span></button>');
  lines.push('    <a class="vk-btn vk-btn-quiet" href="#vk-toc"><i data-lucide="list" aria-hidden="true"></i><span>Danh sách bài</span></a>');
  lines.push('  </div>');
  lines.push('</article>');
  return lines.join('\n');
}

function renderList(items) {
  return [renderToc(items), '<div class="vk-list" id="vk-list">', ...items.map(renderItem), '</div>'].join('\n');
}

function renderSchema(items) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Văn khấn cổ truyền',
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.title,
      url: `${PAGE_URL}#${item.id}`,
    })),
  };
  const json = JSON.stringify(schema, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="van-khan-list-schema">\n${json}\n</script>`;
}

function replaceBlock(html, name, content) {
  const pattern = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!pattern.test(html)) throw new Error(`van-khan.html: missing ${name} markers`);
  return html.replace(pattern, (_match, start, end) => `${start}\n${content}\n${end}`);
}

function render(html, data) {
  const items = data.items || [];
  if (!items.length) throw new Error('data/van-khan.json has no items');
  let out = replaceBlock(html, 'VAN_KHAN_SCHEMA', renderSchema(items));
  out = replaceBlock(out, 'VAN_KHAN_LIST', renderList(items));
  out = out.replace(/(<span id="vk-count">)\d+(<\/span>)/, `$1${items.length}$2`);
  return out;
}

function main() {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const html = fs.readFileSync(PAGE_FILE, 'utf8');
  const out = render(html, data);
  if (out !== html) fs.writeFileSync(PAGE_FILE, out);
  console.log(`van-khan.html: ${data.items.length} bài${out === html ? ' (không đổi)' : ''}`);
}

if (require.main === module) main();

module.exports = { render, DATA_FILE, PAGE_FILE };
