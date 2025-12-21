import * as cheerio from 'cheerio';
// We do not import puppeteer statically to avoid bundling issues on Vercel
import chromium from '@sparticuz/chromium';
import puppeteerCore from 'puppeteer-core';

export interface ClonedPage {
    html: string;
    assets: string[];
    title: string;
}

export async function fetchPage(url: string): Promise<ClonedPage> {
    let browser;
    try {
        if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_VERSION) {
            // Production / Vercel Environment
            browser = await puppeteerCore.launch({
                args: (chromium as any).args,
                defaultViewport: (chromium as any).defaultViewport,
                executablePath: await chromium.executablePath('https://github.com/Sparticuz/chromium/releases/download/v123.0.1/chromium-v123.0.1-pack.tar'),
                headless: (chromium as any).headless,
                ignoreHTTPSErrors: true,
            } as any);
        } else {
            // Local Development Environment
            // Dynamic import to prevent Vercel from trying to bundle full puppeteer
            const puppeteer = (await import('puppeteer')).default;
            browser = await puppeteer.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            });
        }

        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');

        // Navigate and wait for network idle (handling dynamic content)
        try {
            await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
        } catch (e: any) {
            if (e.name === 'TimeoutError' || e.message.includes('Timeout')) {
                console.warn(`Navigation timeout for ${url}. Capturing available content...`);
            } else {
                throw e;
            }
        }

        const html = await page.content();
        await browser.close();

        return parseHtml(html, url);
    } catch (error) {
        console.error('Error fetching page:', error);
        if (browser) await browser.close();
        throw error;
    }
}

export function parseHtml(html: string, baseUrl?: string): ClonedPage {
    const $ = cheerio.load(html);
    const assets: string[] = [];
    const title = $('title').text() || 'Untitled Page';

    if (baseUrl) {
        // Inject <base> tag to handle all relative paths (scripts, images, dynamic fetches)
        // Remove existing base tags to avoid conflicts
        $('base').remove();
        $('head').prepend(`<base href="${baseUrl}">`);

        // Resolve relative links for CSS and Preloads
        $('link').each((_, el) => {
            const href = $(el).attr('href');
            if (href) {
                try {
                    const absoluteUrl = new URL(href, baseUrl).href;
                    $(el).attr('href', absoluteUrl);
                    // assets.push(absoluteUrl); // Optional: track assets
                } catch (e) { }
            }
        });

        // Resolve relative links for Images, Video, Audio, Source
        $('img, video, audio, source, iframe').each((_, el) => {
            const src = $(el).attr('src');
            if (src) {
                try {
                    const absoluteUrl = new URL(src, baseUrl).href;
                    $(el).attr('src', absoluteUrl);
                    assets.push(absoluteUrl);
                } catch (e) { }
            }

            // Handle srcset for images
            const srcset = $(el).attr('srcset');
            if (srcset) {
                // Simple srcset parsing (could be improved)
                const newSrcset = srcset.split(',').map(src => {
                    const [url, descriptor] = src.trim().split(' ');
                    try {
                        return `${new URL(url, baseUrl).href} ${descriptor || ''}`;
                    } catch (e) { return src; }
                }).join(', ');
                $(el).attr('srcset', newSrcset);
            }
        });

        // Resolve scripts - Scripts are now preserved to maintain functionality
        // $('script').remove();
        // $('link[as="script"]').remove();
    }

    return {
        html: $.html(),
        assets,
        title
    };
}
