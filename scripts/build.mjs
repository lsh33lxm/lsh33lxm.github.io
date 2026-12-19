import { readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const argument = name => {
  const i = process.argv.indexOf(name);
  if (i === -1) return null;
  if (!process.argv[i + 1] || process.argv[i + 1].startsWith('--')) throw new Error(`${name} 缺少路径`);
  return path.resolve(process.argv[i + 1]);
};
const contentPath = argument('--content') || path.join(root, 'content/site.json');
const outputPath = argument('--output');
const data = JSON.parse(await readFile(contentPath, 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function url(value) {
  const parsed = new URL(value);
  if (parsed.protocol !== 'https:') throw new Error(`链接必须使用 HTTPS: ${value}`);
  return escape(parsed.href);
}
const link = (href, label) => `<a href="${url(href)}">${escape(label)}</a>`;
function date(value, required = false) {
  if (!value && !required) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value).toISOString().slice(0, 10) !== value) throw new Error(`需要有效 ISO 日期: ${value}`);
}
async function validate() {
  for (const key of ['name', 'identity']) if (!data.profile[key]?.trim()) throw new Error(`profile.${key} 不可为空`);
  if (!data.profile.about?.length || data.profile.about.some(p => !p.trim())) throw new Error('profile.about 需要介绍段落');
  date(data.site.updated, true);
  if (!data.site.url.endsWith('/')) throw new Error('site.url 必须以 / 结尾');
  url(data.site.url);
  Object.values(data.links).forEach(url);
  for (const project of data.projects) {
    for (const key of ['title', 'name', 'kind', 'description', 'image', 'alt', 'source']) if (!project[key]?.trim()) throw new Error(`项目缺少 ${key}`);
    url(project.url);
    if (!/^assets\/[a-z0-9-]+\.webp$/.test(project.image)) throw new Error('需要本地项目图');
    await access(path.join(root, project.image));
    if (project.readme) url(project.readme);
    if (project.demo) url(project.demo);
  }
  for (const item of [...data.writing.items, ...data.writing.xiaohongshuItems]) {
    if (!item.title?.trim() || !item.category?.trim()) throw new Error('文章需要标题和分类');
    date(item.date);
    url(item.url);
  }
  for (const item of data.updates || []) {
    date(item.date, true);
    if (!item.text?.trim() || !item.source?.trim()) throw new Error('动态需要内容与可核实来源');
    if (item.url) url(item.url);
  }
  for (const book of data.books || []) {
    if (!/^[a-z0-9-]+$/.test(book.id) || !book.title || !book.chapters.length) throw new Error('电子书资料不完整');
    await access(path.join(root, 'assets', book.id+'.svg'));
    if (book.url.startsWith('books/')) await access(path.join(root,book.url));
    else { url(book.url); url(book.download); }
  }
  if (data.profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.profile.email)) throw new Error('邮箱格式不正确');
  if (data.profile.photo) {
    if (!/^assets\/[a-z0-9.-]+\.(png|jpg|jpeg|webp|svg)$/i.test(data.profile.photo)) throw new Error('头像必须为 assets/ 中的本地图片');
    if (!data.profile.photoAlt?.trim()) throw new Error('头像需要 photoAlt 替代文本');
    await access(path.join(root, data.profile.photo));
  }
}
await validate();

const icons = {
  work: '<path d="M3 7V5a2 2 0 0 1 2-2h5l3 4h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h9"/>',
  library: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  writing: '<path d="M14 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-8M9 15l1-4 9-9 3 3-9 9z"/>'
};
function section(id, title, content, action = '') {
  const icon = icons[id] ? `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[id]}</svg>` : '';
  return `<section id="${id}" class="section"><div class="section-head"><h2>${icon}${title}</h2>${action}</div>${content}</section>`;
}
const writingItems = [...data.writing.items, ...data.writing.xiaohongshuItems];
const writing = writingItems.map(p => `<li><a href="${url(p.url)}">${p.date ? `<time datetime="${p.date}">${p.date}</time>` : ''}<span>${escape(p.title)}</span><small>${escape(p.category)} ↗</small></a></li>`).join('\n');
const updates = data.updates?.length ? section('updates','近期动态',data.updates.map(p=>`<p>${p.date} · ${p.url ? link(p.url,p.text) : escape(p.text)}</p>`).join('')) : '';
const projects = data.projects.map(p => `<article class="project">
  <a href="${url(p.url)}">
    <div class="shot"><img width="720" height="450" src="${escape(p.image)}" alt="${escape(p.alt)}"></div>
    <h3>${escape(p.name)}<span>${escape(p.title)}</span><b aria-hidden="true">↗</b></h3>
    <p>${escape(p.description)}</p>
  </a>
</article>`).join('\n');
const more = data.more?.length ? `<details class="more"><summary>更多项目（${data.more.length}）</summary>${data.more.map(p=>`<p>${link(p.url,p.name+' ↗')} ${escape(p.label)}</p>`).join('')}</details>` : '';
const profile = data.profile.photo ? `<div class="profile"><img src="${escape(data.profile.photo)}" width="520" height="360" alt="${escape(data.profile.photoAlt)}"></div>` : '';
const books = data.books || [];
function bookList(full) {
  return '<div class="books">'+books.map(book=>{
    const local = book.url.startsWith('books/');
    const href = local ? (full ? book.url.slice(6) : book.url) : url(book.url);
    const download = local ? `href="${href}" download="${escape(book.title)}.html"` : `href="${url(book.download)}"`;
    const chapters = book.chapters.map((t,i)=>{
      const n=String(i).padStart(2,'0');
      return `<li><a href="${href}#ch${n}"><span>${n}</span> ${escape(t)}</a></li>`;
    }).join('');
    return `<article class="book">
      <a class="cover" href="${href}" aria-label="阅读${escape(book.title)}"><img src="${full?'../':''}assets/${book.id}.svg" width="150" height="200" alt=""></a>
      <div><small>${escape(book.subject)} · ${book.chapters.length} 章</small>
      <${full?'h2':'h3'}><a href="${href}">${escape(book.title)}</a></${full?'h2':'h3'}>
      <p>${escape(book.summary)}</p>
      <div class="book-actions"><a href="${href}">开始阅读 →</a>${full?`<a ${download}>下载 ${escape(book.format)} ↓</a>`:''}</div>
      ${full?`<details><summary>章节目录</summary><ol>${chapters}</ol></details>`:''}</div>
    </article>`;
  }).join('')+'</div>';
}
function render(template, values) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`未知模板字段 ${key}`);
    return values[key];
  }).replace(/^[ \t]+$/gm, '');
}
const template = await readFile(path.join(root, 'templates/index.html'), 'utf8');
const home = await readFile(path.join(root, 'templates/home.html'), 'utf8');
const homeBody = render(home,{
  NAME:escape(data.profile.name), IDENTITY:escape(data.profile.identity), PROFILE:profile, PHOTO_CLASS:profile?' has-photo':'',
  ABOUT:data.profile.about.map(p=>`<p>${escape(p)}</p>`).join(''),
  GITHUB:url(data.links.github), XHS:url(data.links.xiaohongshu),
  PROJECTS_SECTION:projects?section('work','精选项目',`<div class="project-list">${projects}</div>${more}`,link(data.links.github+'?tab=repositories','全部仓库 ↗')):'',
  BOOKS_SECTION:books.length?section('library','学习专栏',bookList(false),'<a href="books/index.html">全部电子书 →</a>'):'',
  UPDATES_SECTION:updates,
  WRITING_SECTION:writing?section('writing','学习笔记',`<ul class="writing-list">${writing}</ul>`,link(data.links.notes,'笔记仓库 ↗')):''
});
function page(full) {
  const prefix = full ? '../index.html' : '';
  const nav = [['#top','首页'],...(projects?[['#work','项目']]:[]),...(books.length?[['books','学习专栏']]:[]),...(writing?[['#writing','笔记']]:[])];
  const canonical = data.site.url+(full?'books/':'');
  const schema = full ? {'@context':'https://schema.org','@type':'CollectionPage',url:canonical,name:'Minnn 的学习专栏'} :
    {'@context':'https://schema.org','@type':'ProfilePage',dateModified:data.site.updated,url:canonical,mainEntity:{'@type':'Person',name:data.profile.name,description:data.profile.identity,sameAs:[data.links.github,data.links.xiaohongshu]}};
  return render(template,{
    TITLE:full?'学习专栏 · Minnn':escape(data.site.title),
    DESCRIPTION:full?'交互式电子书，在线逐章阅读或离线下载。':escape(data.site.description),
    URL:url(canonical), SITE:url(data.site.url), ROOT:full?'../':'', HOME:prefix||'#top', YEAR:data.site.updated.slice(0,4),
    NAV:nav.map(([id,label])=>`<a href="${id==='books'?(full?'#top':'books/index.html'):prefix+id}"${id===(full?'books':'#top')?' aria-current="page"':''}>${label}</a>`).join(''),
    BODY:full?`<div class="library-page"><h1>学习专栏</h1><p>交互式电子书 · 按章节阅读，或下载到本地。</p>${bookList(true)}</div>`:homeBody,
    SCHEMA:JSON.stringify(schema).replaceAll('<','\\u003c')
  });
}
const html = page(false);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['','books/',...books.filter(b=>b.url.startsWith('books/')).map(b=>b.url.replace(/index\.html$/,''))].map(p=>`<url><loc>${url(data.site.url+p)}</loc><lastmod>${data.site.updated}</lastmod></url>`).join('')}</urlset>\n`;

const outputs = outputPath ? { [outputPath]: html } : { 'index.html': html, 'books/index.html': page(true), 'sitemap.xml': sitemap, 'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${data.site.url}sitemap.xml\n` };
for (const [name, content] of Object.entries(outputs)) {
  const target = path.isAbsolute(name) ? name : path.join(root, name);
  if (process.argv.includes('--check')) {
    if (await readFile(target, 'utf8') !== content) throw new Error(`${name} 需要重新构建，请运行 npm run build`);
  } else await writeFile(target, content);
}
console.log(`✓ ${data.projects.length} 个项目 · ${writingItems.length} 篇学习记录 · 静态页面${process.argv.includes('--check') ? '一致性检查通过' : '已生成'}`);
