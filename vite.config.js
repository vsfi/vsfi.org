import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync } from 'fs';
import nunjucks from 'nunjucks';
import { faGithub, faTelegram, faVk, faYoutube } from '@fortawesome/free-brands-svg-icons';

function loadSiteData() {
    return JSON.parse(readFileSync('./data/site.json', 'utf-8'));
}

function showAnnouncement() {
    return process.env.SIGN_UP_OPENED === 'true';
}

function isProduction() {
    return process.env.CI === 'true';
}

// Brand icons inlined as SVG at build time (no icon font or CDN). Use in templates: {{ icon('github') }}
const icons = { github: faGithub, telegram: faTelegram, vk: faVk, youtube: faYoutube };

function icon(name) {
    const def = icons[name];
    if (!def) throw new Error(`Unknown icon "${name}"; add it to icons in vite.config.js`);
    const [width, height, , , path] = def.icon;
    return new nunjucks.runtime.SafeString(
        `<svg class="icon" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`
    );
}

// Renders every HTML entry as a Nunjucks template before Vite processes it.
// site.json is re-read on each render so edits show up in the dev server without a restart.
function nunjucksHtml() {
    const env = new nunjucks.Environment(null, { autoescape: true });
    env.addGlobal('icon', icon);
    return {
        name: 'nunjucks-html',
        enforce: 'pre',
        transformIndexHtml: {
            order: 'pre',
            handler: (html) =>
                env.renderString(html, {
                    ...loadSiteData(),
                    signUpOpened: showAnnouncement(),
                    isProduction: isProduction()
                })
        }
    };
}

export default defineConfig({
    base: './',
    appType: 'mpa',
    publicDir: 'public',
    plugins: [
        nunjucksHtml(),
        {
            name: 'dev-server-config',
            configureServer(server) {
                server.middlewares.use((req, _res, next) => {
                    if (req.url.endsWith('/') && !req.url.includes('.')) {
                        req.url = req.url + 'index.html';
                    }
                    next();
                });
            },
            handleHotUpdate({ file, server }) {
                if (file.includes('data/site.json') || file.endsWith('index.html')) {
                    server.ws.send({ type: 'full-reload' });
                }
            }
        }
    ],
    build: {
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                'bashwars/index': resolve(import.meta.dirname, 'bashwars/index.html'),
                'reg/index': resolve(import.meta.dirname, 'reg/index.html')
            }
        },
        outDir: 'dist'
    }
});
