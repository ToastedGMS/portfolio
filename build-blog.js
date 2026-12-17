const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const BASE_URL = 'https://gabrielsiqueira.dev';
const POSTS_JSON = path.join(__dirname, 'blog', 'posts.json');
const POSTS_DIR = path.join(__dirname, 'blog', 'posts');
const SITEMAP_PATH = path.join(__dirname, 'sitemap.xml');

const posts = JSON.parse(fs.readFileSync(POSTS_JSON, 'utf8'));

function escapeHtml(str = '') {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function escapeXml(str = '') {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

marked.use({
	renderer: {
		image({ href, title, text }) {
			const safeHref = escapeHtml(href || '');
			const safeAlt = escapeHtml(text || '');
			const caption = title || text || '';
			const safeCaption = escapeHtml(caption);

			return `<figure class="my-6 flex flex-col items-center">
	<img
		src="${safeHref}"
		alt="${safeAlt}"
		class="w-full rounded-2xl border border-gray-200 shadow-sm m-0"
		loading="lazy"
	/>
	${
		safeCaption
			? `<figcaption class="mt-2 text-center text-xs sm:text-sm text-[#6b6b6b] italic">${safeCaption}</figcaption>`
			: ''
	}
</figure>`;
		},
	},
});

function renderPostPage({ lang, slug, date, meta, htmlContent, hasOtherLang }) {
	const isPt = lang === 'pt';
	const otherLang = isPt ? 'en' : 'pt';
	const otherLangLabel = isPt ? 'English' : 'Português';
	const otherLangUrl = hasOtherLang
		? `/blog/${otherLang}/${slug}/`
		: `/blog/${otherLang}/`;
	const homeUrl = isPt ? '/' : '/en/';
	const blogUrl = `/blog/${lang}/`;
	const postUrl = `${BASE_URL}/blog/${lang}/${slug}/`;
	const backLabel = isPt ? '← Voltar para o Blog' : '← Back to Blog';
	const ogLocale = isPt ? 'pt_BR' : 'en_US';

	const hreflangTags = hasOtherLang
		? `<link rel="alternate" hreflang="pt" href="${BASE_URL}/blog/pt/${slug}/" />
		<link rel="alternate" hreflang="en" href="${BASE_URL}/blog/en/${slug}/" />`
		: '';

	// Define a capa específica do idioma (ou fallback se não houver)
	const coverPath = meta.cover || '';
	const ogImageUrl = coverPath
		? `${BASE_URL}${coverPath}`
		: `${BASE_URL}/images/og-image.webp`;

	// HTML da imagem de capa para o topo do artigo
	const coverHtml = coverPath
		? `<figure class="mb-8 flex flex-col items-center">
			<img
				src="${escapeHtml(coverPath)}"
				alt="${escapeHtml(meta.title)}"
				class="w-full aspect-[1200/630] object-cover rounded-2xl border border-gray-200 shadow-sm m-0"
				fetchpriority="high"
			/>
		   </figure>`
		: '';

	return `<!doctype html>
<html lang="${lang}">
	<head>
		<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<!-- Open Graph Meta Tags -->
		<meta property="og:title" content="${escapeHtml(meta.title)} — Gabriel Siqueira" />
		<meta property="og:description" content="${escapeHtml(meta.summary)}" />
		<meta property="og:image" content="${ogImageUrl}" />
		<meta property="og:url" content="${postUrl}" />
		<meta property="og:type" content="article" />
		<meta property="og:locale" content="${ogLocale}" />

		<!-- Alternate Language Links -->
		${hreflangTags}

		<!-- SEO Meta Description -->
		<meta name="description" content="${escapeHtml(meta.summary)}" />

		<!-- Favicon -->
		<link rel="icon" href="${BASE_URL}/images/favicon.ico" type="image/x-icon" />

		<link
			rel="stylesheet"
			href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
		/>
		<script src="https://cdn.tailwindcss.com?plugins=typography"></script>

		<title>${escapeHtml(meta.title)} — Gabriel Siqueira</title>

		<style>
			article {
				overflow-wrap: break-word;
				word-wrap: break-word;
			}
			article pre,
			article table {
				display: block;
				max-width: 100%;
				overflow-x: auto;
			}
			article code {
				word-break: break-word;
			}
		</style>
	</head>
	<body class="m-0 p-0 bg-[#f4f5f4] font-sans text-[#2b2a2a] overflow-x-hidden">
		<!-- Header -->
		<header
			class="px-4 py-4 bg-white flex flex-wrap justify-between items-center border-b border-gray-300 text-sm fixed top-0 w-full z-50"
		>
			<nav class="w-full flex flex-row justify-between items-center gap-2">
				<a href="${homeUrl}" class="font-extrabold text-base sm:text-lg whitespace-nowrap">
					Gabriel Siqueira
				</a>
				<ul class="list-none flex flex-row items-center gap-3 sm:gap-4">
					<li>
						<a
							href="${homeUrl}"
							class="font-medium text-gray-800 hover:text-[#536461] transition-colors"
							>Home</a
						>
					</li>
					<li>
						<a
							href="${otherLangUrl}"
							class="font-medium text-gray-800 hover:text-[#536461] transition-colors"
							>${otherLangLabel}</a
						>
					</li>
					<li>
						<a
							href="${blogUrl}"
							class="font-medium text-gray-800 hover:text-[#536461] transition-colors"
							>Blog</a
						>
					</li>
				</ul>
			</nav>
		</header>

		<!-- Main -->
		<main class="w-full max-w-[900px] mx-auto px-4 pt-24 pb-12 text-[#2b2a2a] text-sm sm:text-base">
			<div class="mb-6 flex flex-wrap items-center justify-between gap-2 text-sm">
				<a href="${blogUrl}" class="text-[#536461] font-semibold hover:underline">
					${backLabel}
				</a>
				<time class="text-[#6b6b6b]">${escapeHtml(date)}</time>
			</div>

			<article
				class="prose prose-sm sm:prose-base prose-slate max-w-none w-full min-w-0
				       prose-headings:text-[#536461] prose-headings:font-semibold
				       prose-a:text-[#536461] prose-a:break-all sm:prose-a:break-words prose-a:no-underline hover:prose-a:underline
				       prose-strong:text-[#2b2a2a]
				       prose-img:rounded-2xl prose-img:shadow-sm prose-img:mx-auto
				       prose-code:bg-[#f4f5f4] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-[#2b2a2a] prose-code:before:content-none prose-code:after:content-none
				       prose-hr:border-gray-200
				       bg-white p-5 sm:p-10 rounded-2xl border border-gray-200 shadow-sm"
			>
				${coverHtml}
				${htmlContent}
			</article>
		</main>

		<!-- Footer -->
		<footer class="text-center opacity-50 py-2 text-sm">
			<p>© Gabriel Siqueira 2026</p>
		</footer>
	</body>
</html>`;
}

function generateSitemap(postEntries) {
	const staticUrls = [
		{ loc: `${BASE_URL}/`, priority: '1.0' },
		{ loc: `${BASE_URL}/en/`, priority: '0.9' },
		{ loc: `${BASE_URL}/about/pt/`, priority: '0.8' },
		{ loc: `${BASE_URL}/about/en/`, priority: '0.8' },
		{ loc: `${BASE_URL}/blog/pt/`, priority: '0.9' },
		{ loc: `${BASE_URL}/blog/en/`, priority: '0.9' },
	];

	const allUrls = [...staticUrls, ...postEntries];

	const urlBlocks = allUrls
		.map(({ loc, lastmod, priority }) => {
			const lastmodTag = lastmod
				? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>`
				: '';
			return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmodTag}
    <priority>${priority}</priority>
  </url>`;
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlBlocks}
</urlset>
`;
}

let builtCount = 0;
const sitemapPostEntries = [];

for (const post of posts) {
	for (const lang of ['en', 'pt']) {
		const meta = post[lang];
		if (!meta) continue;

		const mdPath = path.join(POSTS_DIR, lang, `${post.slug}.md`);
		if (!fs.existsSync(mdPath)) {
			console.warn(`Skipping missing file: ${mdPath}`);
			continue;
		}

		const otherLang = lang === 'en' ? 'pt' : 'en';
		const otherMdPath = path.join(POSTS_DIR, otherLang, `${post.slug}.md`);
		const hasOtherLang = Boolean(post[otherLang]) && fs.existsSync(otherMdPath);

		const markdown = fs.readFileSync(mdPath, 'utf8');
		const htmlContent = marked.parse(markdown);

		const outDir = path.join(__dirname, 'blog', lang, post.slug);
		fs.mkdirSync(outDir, { recursive: true });
		fs.writeFileSync(
			path.join(outDir, 'index.html'),
			renderPostPage({
				lang,
				slug: post.slug,
				date: post.date,
				meta,
				htmlContent,
				hasOtherLang,
			}),
			'utf8',
		);

		sitemapPostEntries.push({
			loc: `${BASE_URL}/blog/${lang}/${post.slug}/`,
			lastmod: post.date,
			priority: '0.8',
		});

		builtCount++;
		console.log(`Built: blog/${lang}/${post.slug}/index.html`);
	}
}

fs.writeFileSync(SITEMAP_PATH, generateSitemap(sitemapPostEntries), 'utf8');
console.log(`Updated: sitemap.xml (${sitemapPostEntries.length} post URL(s))`);
console.log(`Done. Generated ${builtCount} post page(s).`);
