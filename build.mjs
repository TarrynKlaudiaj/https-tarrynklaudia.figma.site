// node build.mjs            -> public/   (Vercel, clean URLs)
// node build.mjs --preview  -> preview/  (relative links, opens from any folder)
// CONTACT_EMAIL is read from the environment. Without it, contact buttons use LinkedIn.
import fs from 'node:fs/promises';
import path from 'node:path';
import { existsSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { PAGES, ART, ALBUMS, FLYERS, KITCHEN, PRINT, SOCIAL_G, SOCIAL_M, PROTOTYPES, JOBS } from './src/content.mjs';

const PREVIEW = process.argv.includes('--preview'), OUT = PREVIEW ? 'preview' : 'public';
const ORIG = process.env.ORIGINALS || 'originals', SITE = 'https://tarrynklaudia.online';
const MAIL = process.env.CONTACT_EMAIL || '', LI = 'https://www.linkedin.com/in/tarrynklaudia', BE = 'https://www.behance.net/tarrynklaudia';
const CV = '/Tarryn-Klaudia-CV.pdf', CVSRC = 'src/cv.pdf', HASCV = existsSync(CVSRC); // add src/cv.pdf to bring the PDF links back
await fs.rm(OUT, { recursive: true, force: true });
for (const d of [OUT + '/img', OUT + '/fonts', '.cache']) await fs.mkdir(d, { recursive: true });

/* images: 480 / 960 / full WebP, true dimensions on every tag */
const files = readdirSync(ORIG), used = new Map(), DARK = new Set(['ba798c', 'f12b67', 'e56df4']);
async function make(key, max) {
  const local = `src/img/${key}.webp`, src = existsSync(local) ? local : ORIG + '/' + files.find(f => f.startsWith(key));
  const m = await sharp(src).metadata(), W = Math.min(m.width, max), ws = [...new Set([480, 960, W].filter(w => w <= W))];
  if (ws.length > 1 && ws.at(-1) - ws.at(-2) < 160) ws.splice(-2, 1);
  for (const w of ws) {
    const f = `${key}-${w}.webp`, c = '.cache/' + f;
    if (!existsSync(c)) {
      let s = sharp(src).resize({ width: w });
      if (m.hasAlpha) s = s.flatten({ background: DARK.has(key) ? '#080808' : '#FFFFFF' });
      await s.webp({ quality: 77, effort: 6 }).toFile(c);
    }
    await fs.copyFile(c, `${OUT}/img/${f}`);
  }
  return { w: W, h: Math.round(m.height * W / m.width), ws };
}
const img = (key, max = 1800) => { if (!used.has(key)) used.set(key, make(key, max)); return used.get(key); };
const esc = s => String(s).replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
let CUR = '/';
const rel = p => {
  if (!PREVIEW) return p;
  const [a, h] = p.split('#');
  if (a === CV) return `${SITE}${CV}`;
  if (a === CUR && h) return '#' + h;
  const target = a === '/' ? 'index.html' : a.slice(1) + (/\.\w+$/.test(a) ? '' : '.html');
  return (path.posix.relative(path.posix.dirname(CUR === '/' ? 'index.html' : CUR.slice(1) + '.html'), target)) + (h ? '#' + h : '');
};
const set = (k, ws) => ws.map(w => rel(`/img/${k}-${w}.webp`) + ` ${w}w`).join(', ');
async function pic(k, alt, sizes, { eager, cls } = {}) {
  const i = await img(k);
  return `<img src="${rel(`/img/${k}-${i.ws[Math.min(1, i.ws.length - 1)]}.webp`)}" srcset="${set(k, i.ws)}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
}
const zoom = async (k, alt, sizes) => `<a href="${rel(`/img/${k}-${(await img(k)).ws.at(-1)}.webp`)}" data-zoom>${await pic(k, alt, sizes)}</a>`;
const fig = async (k, alt, sizes, cap) => `<figure>${await zoom(k, alt, sizes)}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
// one at a time, because rel() depends on the current page
const all = async (list, f) => { let o = ''; for (const [i, x] of list.entries()) o += await f(x, i); return o; };
const figs = (list, sizes) => all(list, ([k, a]) => fig(k, a, sizes));

const A = '<svg class="arrow" viewBox="0 0 28 16" aria-hidden="true"><path d="M1 8h25M19 1l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const S = '<span class="spark" aria-hidden="true"></span>';
const btn = (h, t) => `<a class="btn" href="${h}">${t} ${A}</a>`, link = (h, t) => `<a class="link" href="${h}"><span>${t}</span> ${A}</a>`;
const css = (await fs.readFile('src/style.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '').replace(/\s*([{};])\s*/g, '$1');
const sitemap = [];

async function page(p, { title, desc, body, preload = '', noDare, noindex, ld }) {
  const nav = [['/#work', 'Work'], ['/about', 'CV'], ['/contact', 'Contact']];
  const html = `<!DOCTYPE html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>${PREVIEW && p === '/' ? '\n<meta name="claude:search" content="Portfolio and online CV of a senior brand, UI/UX and multimedia designer. White and hot pink editorial layout with case studies, a poster gallery, work history and contact details.">' : ''}
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${p}">`}
<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="light">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${p}"><meta property="og:image" content="${SITE}/og.jpg"><meta property="og:locale" content="en_ZA"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${rel('/favicon.svg')}" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" href="${rel('/fonts/playfair-normal.woff2')}" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="${rel('/fonts/worksans.woff2')}" crossorigin>${preload}
<style>${css.replaceAll('FONTS/', rel('/fonts/x.woff2').replace('x.woff2', ''))}</style>${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>
<body>
<a class="sr" href="#main">Skip to content</a>
<header class="nav"><div class="wrap"><a class="mark" href="${rel('/')}">Tarryn Klaudia${S}</a><nav aria-label="Main">${nav.map(([h, t]) => `<a href="${rel(h)}"${h === p ? ' aria-current="page"' : ''}>${t}</a>`).join('')}${noDare ? '' : '<a class="d" href="https://dareagency.co/">DARE Agency</a>'}</nav></div></header>
<main id="main">
${body}
</main>
<footer class="void"><div class="wrap"><span>© 2026 Tarryn Klaudia</span><a href="${LI}" rel="me">LinkedIn</a><a href="${BE}" rel="me">Behance</a>${MAIL ? `<a href="mailto:${MAIL}">Email</a>` : ''}${HASCV ? `<a href="${rel(CV)}">CV as PDF</a>` : ''}</div></footer>
<script src="${rel('/site.js')}" defer></script>
</body>
</html>`;
  const f = OUT + (p === '/' ? '/index' : p) + '.html';
  await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, html);
  if (!noindex) sitemap.push(p);
}
const at = async (p, f) => { CUR = p; await f(); };
const contact = (tag = 'h2', style = '') => `<section class="void sec contact" id="contact"${style}><div class="wrap"><${tag}>Hire the designer, or&nbsp;the&nbsp;<span class="nw"><em>studio.</em>${S}</span></${tag}><div class="doors"><div><h3>The designer</h3><p>For a role, a contract or a collaboration, come straight to me.</p>${MAIL ? btn('mailto:' + MAIL, 'Email Tarryn') + `<a class="mail" href="mailto:${MAIL}">${MAIL}</a>` : btn(LI, 'Message me on LinkedIn')}<a class="mail" href="tel:+27839371895">+27 83 937 1895</a></div><div><h3>The studio</h3><p>For a brand, website or product that needs a full project, start with DARE Agency.</p>${link('https://dareagency.co/', 'Visit dareagency.co')}</div></div></div></section>`;
const two = l => `<div class="two">${l.map(([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>`;

/* ---------- home ---------- */
await at('/', async () => {
  const P = await img('portrait-lean'), psz = '(max-width:860px) 79vw, 39vw', L = '(max-width:760px) 90vw, 56vw', M = '(max-width:760px) 90vw, 35vw';
  const piece = async (h, k, alt, t, d, r, sz, cls = '') => `<a class="piece ${cls}" href="${rel(h)}" data-rv><div class="shot ${r}">${await pic(k, alt, sz)}</div><h3>${t} ${A}</h3><p>${d}</p></a>`;
  const alt = Object.fromEntries([...ART, ...ALBUMS, ['129af4', 'Umsindomusiek presents Toco Toucan']]);
  const w1 = ['86534f', '424d88', 'cc2c9a', '59d5eb', '7a98b6', '83a181', 'da00d6', '4b01a8', 'c13e3d', 'b2f349', '534e89'];
  const w2 = ['ea702b', 'd66d24', 'a2a3c1', 'c6d2ad', '334596', '250ec7', '129af4', '7c297a', '950e1b', '43e956', 'a3db7c'];
  const row = l => all(l, k => pic(k, alt[k], '340px'));
  const rows = [['albums', 'Album artworks', 'Eight covers for electronic music releases, made for print and streaming.', '44255c'], ['flyers', 'Event flyers', 'Eight club and hotel flyers from 2021 and 2022.', 'fly7'], ['social', 'Social campaigns', 'A garden centre and a financial planner, each with a feed of its own.', 'ed4c15'], ['print', 'Print and editorial', 'Catalogues, presentations and stationery that went to the printer.', '904349'], ['game', '2D game level', 'HUD, sprites and environment art for a playable Unity prototype.', 'game-level']];
  await page('/', {
    title: 'Tarryn Klaudia – Senior brand, UI/UX and multimedia designer, Durban',
    desc: 'Senior brand, UI/UX and multimedia designer in Durban, South Africa, and founder of DARE Agency. Case studies, 64 posters, work history and CV.',
    ld: { '@context': 'https://schema.org', '@type': 'Person', name: 'Tarryn Klaudia', url: SITE + '/', jobTitle: 'Founder and Creative Director', image: SITE + '/og.jpg', worksFor: { '@type': 'Organization', name: 'DARE Agency', url: 'https://dareagency.co/' }, alumniOf: 'Stellenbosch Academy of Design and Photography', address: { '@type': 'PostalAddress', addressLocality: 'Durban', addressCountry: 'ZA' }, sameAs: [LI, BE] },
    preload: `\n<link rel="preload" as="image" imagesrcset="${set('portrait-lean', P.ws)}" imagesizes="${psz}" fetchpriority="high">`,
    body: `<section class="hero"><div class="hero-copy"><h1>From first sketch<br>to final <span class="nw"><em>code.</em>${S}</span></h1><p class="sub">I’m a senior brand, UI/UX and multimedia designer in Durban, and the founder of DARE Agency.</p><div class="cta">${btn('#work', 'See the work')}${link(rel('/about'), 'Read my experience')}</div></div><div class="hero-photo">${await pic('portrait-lean', 'Tarryn Klaudia in a white suit, leaning far back against a deep red wall.', psz, { eager: 1 })}</div><div class="bleed" aria-hidden="true"></div></section>
<section class="wrap work" id="work"><h2>Selected work</h2>
<div class="pair">${await piece(PAGES.music, '6c2a31', 'WeR1 player and discovery screens across several phones', 'WeR1 music app', 'Product design and a 94-component Figma library, taken through to App Store and Google Play release.', 'r-land', L)}${await piece(PAGES.akwaaba, 'b2f349', 'Akwaaba pattern in olive and mustard, with drum and eye symbols', 'Akwaaba', 'Identity, patterns and event artwork for a music label.', 'r-port', M, 'drop')}</div>
<div class="pair">${await piece(PAGES.kitchen, '6d1b34', 'Animated kitchen with green cabinets, a kettle and a window over the mountains', 'The Kitchen', 'An animated short, from first storyboard to After Effects.', 'r-port', M, 'drop')}${await piece(PAGES.charter, '86fd3d', 'Pattern of layered fins and waves in ocean blues and teals', 'Big Game Fishing Charter', 'Brand guidelines and website for a South African deep-sea operator.', 'r-land', L)}</div></section>
<section class="void wall" aria-label="Poster collection"><div class="rows"><div class="row">${await row(w1)}</div><div class="row">${await row(w2)}</div></div><div class="wrap foot"><h2>Sixty-four posters, <br>none of them <em>polite.</em></h2>${btn(rel(PAGES.posters), 'Open the gallery')}</div></section>
<section class="sec wrap"><h2 style="margin-bottom:55px">More from the archive</h2><ul class="index">${await all(rows, async ([k, t, d, i]) => `<li><a href="${rel(PAGES[k])}"><h3>${t}</h3><p>${d}</p>${i ? await pic(i, '', '178px') : ''}</a></li>`)}</ul></section>
<section class="sec wrap rf" style="padding-top:0"><div class="rail"><h2>Where I’ve worked</h2>${link(rel('/about'), 'Full experience and skills')}</div><div>${JOBS.map(j => `<div class="job"><h3>${j.who}</h3><p class="when">${j.when}</p><p class="role">${j.role}</p><p class="txt">${j.short}</p></div>`).join('')}</div></section>
${contact()}`,
  });
});

/* ---------- experience and contact ---------- */
await at('/about', async () => page('/about', {
  title: 'Experience and CV – Tarryn Klaudia', desc: 'Work history, skills and education of Tarryn Klaudia: DARE Agency, Menda Trading (WeR1), MVest Finance and Grovida.',
  body: `<section class="head"><div class="wrap rf" style="align-items:end"><div class="rail">${await pic('portrait-gloss', 'Tarryn Klaudia looking over her shoulder in warm evening light.', '(max-width:860px) 90vw, 35vw', { eager: 1 })}</div><div><h1>I design it, then I make it <span class="nw"><em>work.</em>${S}</span></h1><p class="sub" style="margin-top:34px">Over six years across brand, product and motion. I move between creative direction and technical detail, so the idea that gets approved is the one that ships.</p><div class="cta">${HASCV ? btn(rel(CV), 'Open the CV') + link(rel('/contact'), 'Contact me') : btn(rel('/contact'), 'Contact me')}</div></div></div></section>
<section class="sec wrap"><div class="rf"><div class="rail"><h2>Experience</h2></div><div>${JOBS.map(j => `<article class="job"><h3>${j.url ? `<a href="${j.url}">${j.who}</a>` : j.who}</h3><p class="when">${j.when}</p><p class="role">${j.role}, ${j.where}</p><ul>${j.pts.map(([a, b]) => `<li><b>${a}.</b> ${b}</li>`).join('')}</ul></article>`).join('')}</div></div>
<div class="rf"><div class="rail"><h2>What I do</h2></div>${two([['App design', 'Research, wireframes, prototypes and design systems, through to store release.'], ['Web design and build', 'Responsive sites in Figma, React, TypeScript and Tailwind CSS, plus WordPress and Shopify.'], ['Brand and campaign', 'Identity systems, guidelines, print collateral and social content for Instagram, Facebook and LinkedIn.'], ['Posters and illustration', 'Typography, album covers, event artwork, character design and animation.']])}</div>
<div class="rf"><div class="rail"><h2>Tools</h2></div>${two([['Design', 'Figma, Photoshop, Illustrator, InDesign and Lightroom.'], ['Motion and 3D', 'After Effects, Premiere Pro and Cinema 4D.'], ['Web', 'WordPress, Webflow, Framer, Lovable and Claude.'], ['Data and workflow', 'Excel and Numbers with custom macros, Bubble and Stitch.']])}</div>
<div class="rf"><div class="rail"><h2>Education</h2></div><div><div class="job"><h3>BA Visual Communication</h3><p class="when">2015 – 2018</p><p class="role">Stellenbosch Academy of Design and Photography</p><p class="txt">Multimedia, visual studies, marketing and business leadership.</p></div><div class="job"><h3>Matric, IEB</h3><p class="when">2010 – 2014</p><p class="role">Durban Girls’ College</p></div></div></div></section>${contact()}`,
}));
await at('/contact', () => page('/contact', { title: 'Contact – Tarryn Klaudia', desc: 'Contact Tarryn Klaudia about a role, contract or collaboration, or start a project with DARE Agency.', body: contact('h1', ' style="min-height:calc(100svh - 160px)"') }));

/* ---------- case studies ---------- */
const ORDER = [['music', 'WeR1 music app'], ['akwaaba', 'Akwaaba'], ['kitchen', 'The Kitchen'], ['charter', 'Big Game Fishing Charter'], ['posters', 'Posters and visual art'], ['albums', 'Album artworks'], ['flyers', 'Event flyers'], ['social', 'Social campaigns'], ['print', 'Print and editorial'], ['game', '2D game level']];
const study = (key, o) => at(PAGES[key], async () => {
  const n = ORDER[(ORDER.findIndex(x => x[0] === key) + 1) % ORDER.length], body = await o.body();
  await page(PAGES[key], { title: o.title + ' – Tarryn Klaudia', desc: o.desc || o.sub, noDare: o.noDare, body: `<section class="head wrap"><a class="back" href="${rel('/#work')}">${A} All work</a><h1>${o.h1 || o.title}${S}</h1><div class="lede"><p class="sub">${o.sub}</p><dl class="facts">${o.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>
<div class="wrap">${body}</div>
<a class="next void" href="${rel(PAGES[n[0]])}"><div class="wrap"><h2><small>Next</small>${n[1]}</h2>${A}</div></a>` });
});
const T = (h, t = '') => `<div class="t"><h2>${h}</h2>${t ? `<p>${t}</p>` : ''}</div>`;
const lead = async (k, a) => `<div class="lead">${await pic(k, a, F, { eager: 1 })}</div>`;
const block = (t, b) => `<section class="block" data-rv>${t}${b}</section>`;
const gal = (c, b, mt) => `<div class="gal ${c}"${mt ? ' style="margin-top:var(--g)"' : ''}>${b}</div>`;
const F = '92vw', H = '(max-width:560px) 92vw, 44vw', W85 = '(max-width:560px) 92vw, 55vw', W58 = '(max-width:560px) 92vw, 34vw', Q = '(max-width:860px) 45vw, 22vw', TH = '(max-width:860px) 45vw, 29vw';

await study('music', {
  title: 'WeR1 music app', sub: 'A streaming app built around DJ sets, events and the people behind them. I led the product design and the system underneath it.',
  facts: [['Role', 'Lead Digital Designer, Menda Trading'], ['Scope', 'Mobile app, web player, design system'], ['Released', 'App Store and Google Play']],
  body: async () => await lead('6c2a31', 'WeR1 player and discovery screens across several phones')
    + block('', `<div class="gal c58" style="align-items:center">${await fig('dd3f73', 'WeR1 Explore screen with a list of saved DJ sets', W58)}<div class="t" style="margin:0"><h2>Find the set, stay for the night</h2><p>The Explore screen puts events, playlists, sets and artists on one row of tabs, so listeners move between a night out and the recording of it without starting a new search.</p></div></div>`)
    + block(T('Ninety-four components, one source', 'The Figma library covered mobile and desktop. Engineers built from the same prototypes that users tested.'), await fig('e8dbc6', 'Web player flows, component documentation and mobile interaction states in Figma', F))
    + block(T('Watch the prototypes move', 'Screen recordings of six builds, hosted on Google Drive.'), `<ul class="index">${PROTOTYPES.map(([id, a, b]) => `<li><a href="https://drive.google.com/file/d/${id}/view"><h3>${a}</h3><p>${b}</p></a></li>`).join('')}</ul><div class="cta">${link('https://www.behance.net/gallery/245415089/Music-Streaming-App', 'See the project on Behance')}</div>`),
});
await study('akwaaba', {
  title: 'Akwaaba', sub: 'Identity and event artwork for a music label. One set of drums, eyes and woven marks, recoloured for every release.',
  facts: [['Client', 'Umsindomusiek'], ['Scope', 'Identity, patterns, event and release artwork']],
  body: async () => block('', gal('c85', await figs([['a2a3c1', 'Akwaaba pattern in orange']], W85) + await figs([['129af4', 'Umsindomusiek presents Toco Toucan, Berlin']], W58)))
    + block(T('The pattern does the shouting', 'The eye, the drum and the woven border stay fixed. Colour changes with the event, so each release is recognisable before anyone reads the name.'), gal('c4', await figs([['b2f349', 'Pattern in olive and mustard'], ['4cc099', 'Pattern in cobalt'], ['25a309', 'Pattern in emerald'], ['bd3a6f', 'Pattern in blue and teal'], ['8f39bd', 'Pattern in plum'], ['c3b031', 'Pattern in rust'], ['f2fffe', 'Pattern in terracotta'], ['3bb31e', 'Akwaaba wordmark on red']], Q)))
    + block(T('Artists and events'), gal('c3', await figs([['e9f084', 'Akwaaba Volume 2, Tre Donj'], ['374ab7', 'Artist release, Josh DLM'], ['3f7e1d', 'Akwaaba Volume 2'], ['64c4b5', 'Long Lost Projects, Berlin'], ['f40ec5', 'Basotho Blanket, Bulbul Berlin'], ['28d8fd', 'Umsindomusiek group portrait on yellow']], TH)))
    + block(T('The lock-up'), await fig('721845', 'Akwaaba and Umsindomusiek lock-up', F)),
});
await study('kitchen', {
  title: 'The Kitchen', sub: 'A short film about a teabag, a bunch of bananas and a kiwi called Pedro. I drew it, designed it and animated it.',
  facts: [['Type', 'Two-dimensional animated short'], ['Scope', 'Storyboard, characters, scenes, animation'], ['Tool', 'After Effects']],
  body: async () => await lead('6d1b34', 'The finished kitchen: green cabinets, a window over the mountains and a kettle on the counter')
    + block(T('It starts as a line', 'Poses, gestures and rooms, sketched until the story could be read without a word.'), gal('c3', await figs(KITCHEN.boards, TH)))
    + block(T('The cast'), gal('c85', await figs([KITCHEN.cast[0]], W85) + await figs([KITCHEN.cast[1]], W58)) + `<div style="margin-top:var(--g)">${await figs([KITCHEN.cast[2]], F)}</div>`)
    + block(T('Eight views of one house'), gal('c2', await figs(KITCHEN.scenes, H)))
    + block(T('On the timeline'), gal('c58', await figs([KITCHEN.film[0]], W58) + await figs([KITCHEN.film[1]], W85)) + gal('c3', await figs(KITCHEN.film.slice(2), TH), 1)),
});
const DEEP = [['Ivory Sand', '#F4F1EA', 0, 89, 'Headlines on dark'], ['Muted Slate', '#737774', 0, 72, 'Quiet labels'], ['Light Teal', '#45AFB8', 0, 89, 'Pattern and merch'], ['Ocean Blue', '#00A5E4', 0, 89, 'Links and icons'], ['Electric Cyan', '#00A8E8', 0, 144, 'Buttons, highlights'], ['Deep Navy', '#022E56', 1, 144, 'Pattern line, panels'], ['Abyssal Blue', '#001829', 1, 178, 'Alternate sections'], ['Offshore Black', '#050505', 1, 233, 'The page itself']];
await study('charter', {
  title: 'Big Game Fishing Charter', noDare: 1, sub: 'Anyone can sell you the fish. This brand and website sell the day around it.',
  desc: 'Case study: brand identity, guidelines and website for a big game fishing charter in Durban, South Africa, launching in 2027.',
  facts: [['Client', 'Name under wraps until launch'], ['Scope', 'Identity, brand guidelines, website design and build'], ['Location', 'Durban, South Africa'], ['Tools', 'Figma, Next.js, Adobe Creative Cloud']],
  body: async () => await lead('charter-lead', 'Three anglers on deck at dawn, one fighting a fish on a bent rod')
    + block(T('The fish is only part of the story', 'Charter sites tend to look the same: a trophy, a price and a phone number. But nobody comes home talking only about the weight of the fish. They talk about the dark harbour, the quiet run out and the noise when a reel goes. So the brand follows the order of the day.'), `<div class="day">${await all([['charter-day1', 'Before light', 'Sunrise over the console of the boat', 4], ['charter-day2', 'Lines in', 'A gold reel over the wake at first light', 5], ['charter-day3', 'The strike', 'Angler in a storm jacket between two rods as spray comes over the stern', 8], ['charter-day4', 'The run home', 'Pink evening sky over the wake', 5]], async ([k, c, a, f]) => `<figure style="flex:${f}">${await pic(k, a, '(max-width:760px) 45vw, 36vw')}<figcaption>${c}</figcaption></figure>`)}</div>`)
    + block(T('Colour by depth', 'The palette runs from the surface down. Light tones are for reading, cyan is for action, and the deep holds everything else.'), `<ul class="deep">${DEEP.map(([n, h, l, ht, r]) => `<li style="background:${h};color:${l ? '#F4F1EA' : '#050505'};min-height:${ht}px"><b>${n}</b><span>${r}</span><span>${h}</span></li>`).join('')}</ul>`)
    + block('', gal('c58', await figs([['86fd3d', 'Pattern of layered fins and waves in ocean blues and teals']], W58) + await figs([['charter-type', 'Big Shoulders Display specimen reading: The bite is on']], W85)))
    + block(T('Lead with the feeling', 'The first screen gives one line, one photograph and one button. Boat length, engines and capacity sit quietly underneath for the people who need them.'), await fig('charter-home', 'Home page: Chase the fish. Chase the story.', F))
    + block(T('What’s biting, and when?', 'Every angler asks it first, so the site answers it in one look: six species across twelve months.'), await fig('charter-calendar', 'Seasonal calendar of six species, rated from off season to peak', F))
    + block(T('Three ways out to sea'), gal('c85', await figs([['charter-standard', 'Standard charter card with what is included']], W85) + await figs([['charter-bespoke', 'Bespoke charter card with what is included']], W58)))
    + block('', await fig('charter-skipper', 'About page: The skipper. Captain. Boss man. Bad influence.', F))
    + block(T('Planned from a phone', 'The calendar scrolls sideways under a thumb, and every card ends in the same action.'), gal('c3', await figs([['charter-m1', 'Home page on a phone'], ['charter-m2', 'Seasonal calendar on a phone'], ['charter-m3', 'Standard charter on a phone']], TH)))
    + block(T('Booking starts with a conversation', 'The form asks how much fishing you have done before it asks for a date, so the skipper can plan the right trip.'), await fig('charter-booking', 'Booking form asking for contact details and fishing experience', F)),
});
await study('posters', {
  title: 'Posters and visual art', h1: 'Sixty-four posters, none of them <em>polite.</em>', sub: 'Club nights, festivals, radio seasons, pattern and paint. Open any piece to see it full size.', desc: 'Sixty-four posters, patterns and event artworks by Tarryn Klaudia for Akwaaba, Ekhaya, Skyland and Detuned Events.',
  facts: [['Made for', 'Umsindomusiek, Ekhaya, Skyland, Detuned Events']],
  body: async () => `<div class="block mas">${await all(ART, ([k, a]) => zoom(k, a, '(max-width:700px) 45vw, (max-width:1100px) 29vw, 22vw'))}</div>`,
});
await study('albums', {
  title: 'Album artworks', sub: 'Eight square covers for electronic music releases. Each one has to work at the size of a thumbnail first.', facts: [['Format', 'Square, for print and streaming']],
  body: async () => block('', gal('c85', await figs([ALBUMS[4]], W85) + await figs([ALBUMS[0]], W58)) + gal('c3', await figs([1, 2, 3, 5, 6, 7].map(i => ALBUMS[i]), TH), 1)),
});
await study('flyers', {
  title: 'Event flyers', sub: 'Seven First Thursday club nights in Durban North, and one hotel launch. Same night every month, never the same room.', facts: [['Years', '2021 and 2022'], ['Format', 'Print and social']],
  body: async () => block('', gal('c2', await figs(FLYERS.map((a, i) => ['fly' + (i + 1), a]), H))),
});
await study('social', {
  title: 'Social campaigns', sub: 'Two very different feeds: a garden centre that posts every season, and a financial planner who asks harder questions than most.',
  facts: [['Clients', 'Grovida and MVest Finance'], ['Channels', 'Instagram and Facebook'], ['Tools', 'Photoshop, Illustrator, Lightroom']],
  body: async () => await lead('8eaf1f', 'Grovida social content grid of seasonal posts, promotions and product spotlights')
    + block(T('Grovida: a feed that follows the garden', 'More than fifty posts and stories covering seasons, sales, competitions and growing advice, with one identity across all of them.'), gal('c4', await figs(SOCIAL_G, Q)) + gal('c2', await figs([['570c1c', 'Grovida identity and three business card variations'], ['f158c7', 'Grovida website, catalogue, giveaway and seasonal content']], H), 1))
    + block(T('MVest Finance: money, without the jargon', 'Short, direct posts about behaviour rather than products. One orange, one serif and plenty of white.'), gal('c3', await figs(SOCIAL_M, TH))),
});
await study('print', {
  title: 'Print and editorial', sub: 'Work that had to survive the printer: catalogues, folders, booklets, vouchers and flyers.', facts: [['Clients', 'Grovida, Koala Cafe, MVest Finance'], ['Tools', 'Illustrator, Photoshop, Affinity Publisher']],
  body: async () => `<div class="block gal c2" style="row-gap:55px">${await all(PRINT, ([k, t, d]) => fig(k, t, H, `<b>${t}</b>${d}`))}</div>`,
});
await study('game', {
  title: '2D game level', sub: 'A playable Unity prototype. I designed the HUD, drew the character sprites and built the world they run through.', facts: [['Engine', 'Unity'], ['Scope', 'HUD, sprites, environment art']],
  body: async () => await lead('game-forest', 'Side-scrolling forest background in black and grey, with bare trees, a ladder and a house raised on brick stacks')
    + block('', `<div class="gal c58" style="align-items:center">${await fig('game-haji', 'Haji, the hero: a small boy with a striped, painted face and black pencil limbs', W58)}<div class="t" style="margin:0"><h2>Haji falls out of his own house</h2><p>He is a small boy who wakes up inside his dream. His house stands on towering stacks of brick, and he only notices once he has stepped outside. The level is his way back up, collecting what he needs to fight what he meets.</p></div></div>`)
    + block(T('Twenty-four drawings, one run', 'The pencil and paint texture stays in every frame, so he still looks drawn by hand when he moves.'), await fig('game-run', 'Sprite sheet of Haji’s run cycle in twenty-four frames', F))
    + block('', `<div class="gal c85" style="align-items:center">${await fig('game-play', 'Gameplay: Haji meets an enemy on a hill of dead trees, with a red health bar at the top left', W85)}<div class="t" style="margin:0"><h2>Only the health bar is red</h2><p>The world stays grey, so the one thing a player has to check mid-fight is the one thing with colour.</p></div></div>`)
    + block('', two([['HUD', 'Health, score, map and prompts, placed to be read at a glance.'], ['Sprites', 'Walk cycles, idle states and attacks for Unity’s 2D animation tools.'], ['Environment', 'Tiles, background layers and scenes composed for parallax.']]).replace('class="two"', 'class="two" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))"') + `<div class="cta">${btn('https://www.behance.net/gallery/131152161/2D-Game-Design-Concept-Game-Level-%28Unity%29', 'See it on Behance')}</div>`),
});
await at('/404', () => page('/404', { noindex: 1, title: 'Page not found – Tarryn Klaudia', desc: 'This page has moved.', body: `<section class="head wrap"><h1>This page has <span class="nw"><em>moved.</em>${S}</span></h1><p class="sub" style="margin:34px 0">The work is all still here.</p>${btn(rel('/#work'), 'See the work')}</section>` }));

/* ---------- static files ---------- */
for (const f of await fs.readdir('src/fonts')) await fs.copyFile('src/fonts/' + f, `${OUT}/fonts/${f}`);
await fs.copyFile('src/site.js', OUT + '/site.js');
await fs.copyFile('src/favicon.svg', OUT + '/favicon.svg');
if (!PREVIEW) {
  if (HASCV) await fs.copyFile(CVSRC, OUT + CV);
  if (existsSync('src/og.jpg')) await fs.copyFile('src/og.jpg', OUT + '/og.jpg');
  await fs.writeFile(OUT + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  await fs.writeFile(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemap.map(p => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`);
}
console.log(OUT, sitemap.length, 'pages', used.size, 'images');
