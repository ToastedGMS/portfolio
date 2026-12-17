const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const BASE_URL = 'https://gabrielsiqueira.dev';
const POSTS_JSON = path.join(__dirname, 'blog', 'posts.json');
const POSTS_DIR = path.join(__dirname, 'blog', 'posts');

const posts = JSON.parse(fs.readFileSync(POSTS_JSON, 'utf8'));

function escapeHtml(str = '') {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function renderPostPage({ lang, slug, date, meta, htmlContent, hasOtherLang }) {
	const isPt = lang === 'pt';
	const otherLang = isPt ? 'en' : 'pt';
	const otherLangLabel = isPt ? 'English' : 'Português';
	const otherLangUrl = hasOtherLang
		? `/blog/${otherLang}/${slug}/`
		: `/blog/${otherLang}/`;
	const homeUrl = isPt ? '/' : '/english/';
	const blogUrl = `/blog/${lang}/`;
	const aboutUrl = `/about/${lang}/`;
	const postUrl = `${BASE_URL}/blog/${lang}/${slug}/`;
	const backLabel = isPt ? '← Voltar para o Blog' : '← Back to Blog';
	const ogLocale = isPt ? 'pt_BR' : 'en_US';

	return `<!doctype html>
<html lang="${lang}">
	<head>
		<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<meta property="og:title" content="${escapeHtml(meta.title)} — Gabriel Siqueira" />
		<meta property="og:description" content="${escapeHtml(meta.summary)}" />
		<meta property="og:image" content="${BASE_URL}/images/og-image.webp" />
		<meta property="og:url" content="${postUrl}" />
		<meta property="og:type" content="article" />
		<meta property="og:locale" content="${ogLocale}" />
		<meta name="description" content="${escapeHtml(meta.summary)}" />
		<link rel="icon" href="${BASE_URL}/images/favicon.ico" type="image/x-icon" />
		<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css" />
		<script src="https://cdn.tailwindcss.com?plugins=typography"></script>
		<title>${escapeHtml(meta.title)} — Gabriel Siqueira</title>
	</head>
	<body class="m-0 p-0 bg-[#f4f5f4] font-sans text-[#2b2a2a]">
		<header class="px-4 py-4 bg-white flex flex-wrap justify-between items-center border-b border-gray-300 text-sm fixed top-0 w-full z-50">
			<nav class="w-full flex flex-row justify-between items-center gap-2">
				<a href="${homeUrl}" class="font-extrabold text-lg">Gabriel Siqueira</a>
				<ul class="list-none flex flex-row gap-2 sm:gap-4 mt-2 sm:mt-0">
					<li><a href="${homeUrl}" class="font-medium text-gray-800 hover:text-[#536461] transition-colors">Home</a></li>
					<li><a href="${otherLangUrl}" class="font-medium text-gray-800 hover:text-[#536461] transition-colors">${otherLangLabel}</a></li>
					<li><a href="${aboutUrl}" class="font-medium text-gray-800 hover:text-[#536461] transition-colors">${isPt ? 'Sobre' : 'About'}</a></li>
					<li><a href="${blogUrl}" class="font-medium text-gray-800 hover:text-[#536461] transition-colors">Blog</a></li>
				</ul>
			</nav>
		</header>

		<main class="max-w-[800px] mx-auto px-4 pt-24 pb-16">
			<div class="mb-6 flex items-center justify-between text-sm">
				<a href="${blogUrl}" class="text-[#536461] font-medium hover:underline">${backLabel}</a>
				<time class="text-gray-500">${escapeHtml(date)}</time>
			</div>
			<article class="prose prose-slate max-w-none bg-white p-6 sm:p-10 rounded-2xl border border-gray-200 shadow-sm">
				${htmlContent}
			</article>
		</main>

		<footer class="text-center opacity-50 py-6 text-sm">
			<p>© Gabriel Siqueira 2026</p>
		</footer>
	</body>
</html>`;
}

let builtCount = 0;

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

		builtCount++;
		console.log(`Built: blog/${lang}/${post.slug}/index.html`);
	}
}

console.log(`Done. Generated ${builtCount} post page(s).`);
