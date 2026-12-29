const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const cheerio = require('cheerio');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const series = cheerio.load(read('lang-sap-tet/index.html'));
const post = JSON.parse(read('news.json')).items.find(item => item.slug === 'gioi-thieu-hoat-hinh-lang-sap-tet');
const origin = 'https://saptet.vn';
const playlistId = 'PLWkU7to4ZWAg';
const playlistUrl = `https://www.youtube.com/playlist?list=${playlistId}&utm=saptetvn`;

test('the first five episodes link to the matching YouTube videos in order', () => {
  const ids = ['C8FVKiBtT8I', 'ziiboRdUS9s', 'pUt6jJF3M5A', 'F14xSyxejfI', '0cJDqw25X7o'];
  const episodes = series('#cac-tap a[href^="https://www.youtube.com/watch"]');
  const schema = JSON.parse(series('script[type="application/ld+json"]').text());
  assert.ok(episodes.length >= ids.length);
  ids.forEach((id, index) => {
    const card = episodes.eq(index);
    const url = `https://www.youtube.com/watch?v=${id}&list=${playlistId}`;
    assert.equal(card.attr('href'), url + '&utm=saptetvn');
    assert.equal(card.find('.village-number').text(), 'Tập ' + (index + 1));
    assert.equal(schema.episode[index].url, url);
    assert.equal(schema.episode[index].name, card.find('h3').text());
    assert.equal(schema.episode[index].description, card.find('p').text());
    const cover = card.find('img').attr('src');
    assert.equal(schema.episode[index].image, origin + cover);
    assert.ok(fs.existsSync(path.join(root, cover)));
  });
  assert.equal(series('.village-play').attr('href'), episodes.first().attr('href'));
});

test('homepage, series and article link together and the cover matches the news feed', () => {
  const home = cheerio.load(read('index.html'));
  const article = cheerio.load(read(new URL(post.detailPage, origin).pathname));
  const url = new URL(post.links.canonicalUrl);
  const cover = new URL(post.thumbnailUrl, origin);
  const schema = JSON.parse(article('#article-schema').text());
  assert.equal(home('#lang-sap-tet .village-play').attr('href'), '/lang-sap-tet/?utm=saptetvn');
  assert.equal(home('#lang-sap-tet .village-link').attr('href'), url.pathname + '?utm=saptetvn');
  assert.equal(series('.village-story').attr('href'), url.pathname + '?utm=saptetvn');
  assert.equal(article('#news-source-button').attr('href'), '/lang-sap-tet/?utm=saptetvn');
  assert.equal(schema.datePublished, post.publishedAt);
  assert.ok(fs.existsSync(path.join(root, cover.pathname)));
  assert.equal(article('.news-cover').attr('src'), cover.pathname);
  assert.equal(post.thumbnailSource.url, cover.href);
  assert.equal(schema.image, cover.href);
  assert.equal(article('meta[property="og:image"]').attr('content'), cover.href);
  assert.equal(article('meta[name="twitter:image"]').attr('content'), cover.href);
});

test('series links and the clean article redirect include one utm parameter', () => {
  const article = cheerio.load(read(new URL(post.detailPage, origin).pathname));
  for (const $ of [series, article]) {
    assert.equal($('main a[href^="https://www.youtube.com/playlist"]').attr('href'), playlistUrl);
    $('main a[href]:not([href^="#"])').each((_, link) => {
      const url = new URL($(link).attr('href'), origin);
      if (url.hostname === 'www.youtube.com') {
        assert.deepEqual(url.searchParams.getAll('list'), [playlistId], url.href);
      }
      assert.deepEqual(url.searchParams.getAll('utm'), ['saptetvn'], url.href);
    });
  }
  assert.equal(post.source.url, playlistUrl);
  assert.equal(post.detailPage, `./tin-tuc/${post.slug}.html?utm=saptetvn`);
  const redirect = cheerio.load(read(`tin-tuc/${post.slug}/index.html`));
  const target = `../${post.slug}.html?utm=saptetvn`;
  assert.equal(redirect('link[rel="canonical"]').attr('href'), post.links.canonicalUrl);
  assert.equal(redirect('meta[http-equiv="refresh"]').attr('content'), '0;url=' + target);
  assert.equal(redirect('script').text(), `location.replace("${target}");`);
  assert.equal(redirect('a').attr('href'), target);
});

test('Hoạt hình Tết has distinct series and article metadata with clean canonical URLs', () => {
  const home = cheerio.load(read('index.html'));
  const article = cheerio.load(read(new URL(post.detailPage, origin).pathname));
  const sitemap = read('sitemap.xml');
  const keyword = /hoạt hình tết/iu;
  assert.match(home('#lang-sap-tet h2').text(), keyword);
  assert.match(home('#lang-sap-tet .village-play').text(), keyword);
  assert.notEqual(series('title').text(), article('title').text());
  for (const [$, canonical] of [[series, origin + '/lang-sap-tet/'], [article, post.links.canonicalUrl]]) {
    const description = $('meta[name="description"]').attr('content');
    assert.match($('title').text(), keyword);
    assert.match($('h1').text(), keyword);
    assert.match(description, keyword);
    assert.equal($('meta[property="og:description"]').attr('content'), description);
    assert.equal($('meta[name="twitter:description"]').attr('content'), description);
    assert.equal($('link[rel="canonical"]').attr('href'), canonical);
    assert.equal($('meta[property="og:url"]').attr('content'), canonical);
    assert.ok(sitemap.includes(`<loc>${canonical}</loc>`));
  }
  const blog = JSON.parse(article('#article-schema').text());
  const show = JSON.parse(series('script[type="application/ld+json"]').text());
  assert.equal(blog.headline, post.title);
  assert.equal(blog.description, post.summary);
  assert.equal(blog.about['@id'], show['@id']);
});
