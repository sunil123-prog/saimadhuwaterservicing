import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import sharp from 'sharp';

function publicFiles(siteUrl) {
  const originalImages = readdirSync('images').filter((name) => /\.(avif|webp|jpe?g|png)$/i.test(name));
  const optimizedImages = new Map();
  const photoWidths = {
    'logo.webp': [96],
    'service2.webp': [640, 1000],
    'bikewash.jpg': [640, 1024],
    'matwash.jpg': [640, 800],
    'vacum.jpg': [640, 1024],
    'vehicalwash.jpg': [612],
  };
  for (const name of originalImages) {
    const widths = photoWidths[name] ?? [640, 1280];
    for (const width of widths) {
      optimizedImages.set('images/optimized/' + name + '-' + width + '.webp', [name, width]);
    }
  }

  function optimize(name, width) {
    return sharp(resolve('images', name))
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: name === 'logo.webp' ? 84 : 75 })
      .toBuffer();
  }

  return {
    name: 'business-static-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url, 'http://localhost').pathname;
        const prefix = path.lastIndexOf('/images/optimized/');
        const asset = prefix === -1 ? undefined : optimizedImages.get(path.slice(prefix + 1));
        if (!asset) return next();

        optimize(...asset).then((bytes) => {
          response.setHeader('Content-Type', 'image/webp');
          response.end(bytes);
        }).catch(next);
      });
    },
    async generateBundle() {
      for (const name of originalImages) {
        this.emitFile({
          type: 'asset',
          fileName: 'images/' + name,
          source: readFileSync(resolve('images', name)),
        });
      }
      await Promise.all([...optimizedImages].map(async ([fileName, asset]) => {
        this.emitFile({ type: 'asset', fileName, source: await optimize(...asset) });
      }));
      if (!siteUrl) return;

      const escaped = siteUrl.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escaped}</loc></url></urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`,
      });
    },
    transformIndexHtml(html) {
      if (!siteUrl) return html;
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: siteUrl }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: siteUrl }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: new URL('images/service1.jpg', siteUrl).href }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:image', content: new URL('images/service1.jpg', siteUrl).href }, injectTo: 'head' },
      ];
    },
  };
}

export default defineConfig(({ mode }) => {
  const values = loadEnv(mode, process.cwd(), '');
  const siteUrl = values.SITE_URL ? new URL(values.SITE_URL.replace(/\/?$/, '/')) : null;
  if (siteUrl && (siteUrl.protocol !== 'https:' || siteUrl.search || siteUrl.hash || siteUrl.username || siteUrl.password)) {
    throw new Error('SITE_URL must be the public HTTPS URL, with no credentials, query, or fragment.');
  }

  return {
    base: values.BASE_PATH || siteUrl?.pathname || './',
    define: {
      'import.meta.env.VITE_CAR_MODEL': JSON.stringify(
        values.VITE_CAR_MODEL !== 'false' && existsSync('public/models/car-concept.glb'),
      ),
    },
    plugins: [tailwindcss(), publicFiles(siteUrl?.href)],
    build: { chunkSizeWarningLimit: 650 },
  };
});
