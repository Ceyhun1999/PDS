# Собирает шесть страниц статей из шаблона страницы «Статьи» (шапка, корзина, подвал, кнопка связи)
# и переводит «Подробнее» на плитках списка на эти страницы.
import re, json, html, math
import os
exec(open(os.path.join(os.path.dirname(__file__), 'article-data.py'), encoding='utf-8').read())
ROOT = '/Users/jeywastudio/Desktop/kwork/оружие/'
BASE = open(ROOT + 'articles.html', encoding='utf-8').read()

def words(a):
    t = a['lead'] + ' ' + ' '.join(p for _, ps in a['sections'] for p in ps)
    return len(t.split())

def hero(a):
    if a['img']:
        n = a['img']
        return f'''<figure class="article__hero">
      <picture>
        <source type="image/avif" srcset="assets/img/articles/{n}-wide.avif?v=2">
        <img src="assets/img/articles/{n}-wide.webp?v=2" width="1600" height="900" alt="" fetchpriority="high">
      </picture>
    </figure>'''
    return '''<figure class="article__hero article__hero--product">
      <picture>
        <source type="image/avif" srcset="assets/img/hero/hero-olive-left-1440.avif">
        <img src="assets/img/hero/hero-olive-left-1440.webp" width="1440" height="1080" alt="Платформа Сыч-2: оливковая рамка, чёрный кожух, накладка на рукояти" fetchpriority="high">
      </picture>
    </figure>'''

def related(a):
    i = ARTICLES.index(a)
    picks = [ARTICLES[(i + k) % len(ARTICLES)] for k in (1, 2, 3)]
    out = []
    for r in picks:
        src = f'assets/img/articles/{r["img"]}' if r['img'] else 'assets/img/hero/hero-olive-left-1440'
        cls = 'related__pic' + ('' if r['img'] else ' related__pic--product')
        out.append(f'''        <li>
          <a class="related__card" href="{r['slug']}.html">
            <picture class="{cls}">
              <source type="image/avif" srcset="{src}.avif">
              <img src="{src}.webp" alt="" loading="lazy" decoding="async">
            </picture>
            <span class="related__tag">{r['tag']}</span>
            <span class="related__title">{r['title']}</span>
          </a>
        </li>''')
    return '\n'.join(out)

for a in ARTICLES:
    mins = max(1, math.ceil(words(a) / 180))
    toc = '\n'.join(f'          <li><a href="#s{k}">{t}</a></li>' for k, (t, _) in enumerate(a['sections'], 1))
    body = '\n'.join(
        f'      <h2 id="s{k}">{t}</h2>\n' + '\n'.join(f'      <p>{p}</p>' for p in ps)
        for k, (t, ps) in enumerate(a['sections'], 1))
    main = f'''<main id="main">
  <!-- ===== Статья ===== собрана article-build.py из данных статьи; общие части страницы — как у «Статей».
       Об изделии — только заявленное заказчиком. Снимки CC0 (источники — в комментарии articles.html). -->
  <article class="article" aria-labelledby="article-title" data-header-solid>
    <nav class="crumbs" aria-label="Вы здесь">
      <ol>
        <li><a href="index.html">Главная</a></li>
        <li><a href="articles.html">Статьи</a></li>
        <li><span aria-current="page">{a['title']}</span></li>
      </ol>
    </nav>

    <header class="article__head">
      <p class="article__meta"><span class="article__tag">{a['tag']}</span> <span class="article__time">{mins} мин чтения</span></p>
      <h1 class="article__title" id="article-title">{a['title']}</h1>
      <p class="article__lead">{a['lead']}</p>
    </header>

    {hero(a)}

    <div class="article__layout">
      <nav class="article__toc" aria-labelledby="toc-title">
        <p class="article__toc-title" id="toc-title">В статье</p>
        <ol>
{toc}
        </ol>
      </nav>
      <div class="article__body">
{body}
        <p class="article__back"><a href="articles.html">Все статьи</a></p>
      </div>
    </div>
  </article>

  <section class="related" aria-labelledby="related-title">
    <h2 class="related__heading" id="related-title">Ещё статьи</h2>
    <ul class="related__list">
{related(a)}
    </ul>
  </section>
</main>'''
    s = BASE
    i = s.index('<main id="main">'); j = s.index('</main>') + len('</main>')
    s = s[:i] + main + s[j:]
    s = re.sub(r'<title>.*?</title>', f'<title>{a["title"]} — Пром. Дизайн Смоленск</title>', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(a["lead"], quote=True)}">', s, count=1)
    s = re.sub(r'assets/css/pages/articles\.css\?v=\d+', 'assets/css/pages/article.css?v=1', s)
    s = s.replace('  <script src="assets/js/pages/articles.js?v=1" defer></script>\n', '')
    # раздел «Статьи» в шапке и меню остаётся отмеченным (aria-current уже стоит в шаблоне)
    img = f'assets/img/articles/{a["img"]}-wide.webp' if a['img'] else 'assets/img/hero/hero-olive-left-1440.webp'
    ld = [{"@context": "https://schema.org", "@type": "Article", "headline": a['title'], "description": a['lead'],
           "image": img, "inLanguage": "ru", "publisher": {"@type": "Organization", "name": "Пром. Дизайн Смоленск"}},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "Главная", "item": "index.html"},
              {"@type": "ListItem", "position": 2, "name": "Статьи", "item": "articles.html"},
              {"@type": "ListItem", "position": 3, "name": a['title']}]}]
    s = s.replace('</head>', '  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>\n</head>', 1)
    open(ROOT + a['slug'] + '.html', 'w', encoding='utf-8').write(s)
    print(a['slug'], mins, 'мин')

# список: «Подробнее» — ссылка на страницу статьи; выдвижной текст больше не нужен
p = ROOT + 'articles.html'; s = open(p, encoding='utf-8').read()
CH = '<svg viewBox="0 0 8 12" aria-hidden="true" focusable="false"><path d="M1.5 1.5 6 6l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
for k, a in enumerate(ARTICLES, 1):
    s = re.sub(rf'<button class="post__more" type="button" aria-expanded="false" aria-controls="post-{k}-full">Подробнее.*?</button>',
               f'<a class="post__more" href="{a["slug"]}.html" aria-label="Подробнее: {a["title"].lower()}">Подробнее{CH}</a>', s, count=1, flags=re.S)
    s = re.sub(rf'\n          <div class="post__full" id="post-{k}-full">.*?</div>', '', s, count=1, flags=re.S)
s = s.replace('  <script src="assets/js/pages/articles.js?v=1" defer></script>\n', '')
s = s.replace('       Отдельных страниц статей нет: «Подробнее» выдвигает полный текст внутри плитки (articles.js). Без JS полный текст стоит под плиткой.',
              '       «Подробнее» ведёт на страницу статьи (article-….html, собраны article-build.py).')
s = re.sub(r'articles\.css\?v=\d+', 'articles.css?v=9', s)
open(p, 'w', encoding='utf-8').write(s)
print('list links:', s.count('class="post__more" href='), 'full left:', s.count('post__full'))
