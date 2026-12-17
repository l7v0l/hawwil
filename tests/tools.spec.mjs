import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS } from '../js/registry.js';

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const fx = name => path.join(fixturesDir, name);

const TOOL_FIXTURES = {
  'images-to-pdf': [fx('sample.png')],
  'pdf-to-images': [fx('sample.pdf')],
  'image-converter': [fx('sample.png')],
  'text-to-pdf': [fx('sample.txt')],
  'docx-to-pdf': [fx('sample.docx')],
  'heic-to-jpg': [fx('sample.heic')],
  'merge-pdf': [fx('sample.pdf'), fx('sample-2.pdf')],
  'split-pdf': [fx('sample.pdf')],
  'rotate-pdf': [fx('sample.pdf')],
  'organize-pdf': [fx('sample.pdf')],
  'video-to-audio': [fx('sample.webm')],
  'audio-to-video': [fx('sample.wav')],
  'compress': [fx('sample.png')],
  'compress-image': [fx('sample.png')],
  'compress-pdf': [fx('sample.pdf')],
  'zip-files': [fx('sample.txt')],
};

test('every tool in registry.js has a fixture mapping', () => {
  expect(Object.keys(TOOL_FIXTURES).sort()).toEqual(TOOLS.map(t => t.id).sort());
});

for (const tool of TOOLS) {
  test(`${tool.id} loads, processes sample file, and renders a result`, async ({ page, baseURL }) => {
    const pageErrors = [];
    const consoleErrors = [];
    const externalRequests = [];

    page.on('pageerror', err => pageErrors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('request', req => {
      const url = req.url();
      if (!url.startsWith(baseURL) && !url.startsWith('data:') && !url.startsWith('blob:')) {
        externalRequests.push(url);
      }
    });

    await page.goto(`/${tool.id}.html`);

    const fileInput = page.locator('#tool-root label.drop input[type="file"]');
    await expect(fileInput).toBeAttached();
    await fileInput.setInputFiles(TOOL_FIXTURES[tool.id]);

    const goBtn = page.locator('#tool-root > .act button.btn');
    await expect(goBtn).toBeEnabled();
    await goBtn.click();

    const firstResult = page.locator('ul.res li').first();
    await expect(firstResult).toBeVisible({ timeout: 25_000 });
    await expect(firstResult.locator('a[download]')).toHaveAttribute('href', /^blob:/);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
  });
}

