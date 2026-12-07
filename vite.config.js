import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync } from 'fs';
import nunjucks from 'nunjucks';

function loadSiteData() {
    return JSON.parse(readFileSync('./data/site.json', 'utf-8'));
}

function showAnnouncement() {
    return process.env.SIGN_UP_OPENED === 'true';
}

function isProduction() {
    return process.env.CI === 'true';
}

// Renders every HTML entry as a Nunjucks template before Vite processes it.
// site.json is re-read on each render so edits show up in the dev server without a restart.
function nunjucksHtml() {
    const env = new nunjucks.Environment(null, { autoescape: true });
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
