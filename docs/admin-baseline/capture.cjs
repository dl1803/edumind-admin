// Run from edumind-admin after the isolated fixture build described in README.md.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { chromium, expect } = require('playwright/test');
const fixtures = require('./fixtures.cjs');

if (!process.argv[2]) throw new Error('Pass a new output directory, optionally followed by --flows');
const output = path.resolve(process.argv[2]);
fs.mkdirSync(output);
const origin = 'http://localhost:3418';
const pages = {
  '01': '/login', '02': '/dashboard', '03': '/courses', '04-new': '/courses/new',
  '04-edit': '/courses/crs-01/edit', '05': '/courses/crs-01', '06': '/categories',
  '07': '/videos', '08-upload': '/videos/upload', '08-pipeline': '/videos/pipeline?videoId=v1',
  '09': '/videos/transcript?videoId=v1', '10': '/questions', '11-new': '/questions/new',
  '11-edit': '/questions/qst-01/edit', '12': '/exercises', '13-new': '/exercises/new',
  '13-edit': '/exercises/exr-02/edit', '14': '/instructors', '15-new': '/instructors/new',
  '15-edit': '/instructors/i1/edit', '16': '/students', '17': '/students/s1',
  '18': '/revenue', '19': '/reports/learning', '20': '/reports/ai', '21': '/settings',
  root: '/', alias: '/courses/categories', reports: '/reports', demo: '/ui-demo',
  table: '/dev/data-table',
};
const redirects = { root: '/dashboard', alias: '/categories', reports: '/reports/learning' };
const logs = {};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function capture(browser, id, scenario = 'default', width = 1440) {
  const label = [id, scenario === 'default' ? '' : scenario, width === 1440 ? '' : width].filter(Boolean).join('-');
  const context = await browser.newContext({
    viewport: { width, height: 900 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh',
    deviceScaleFactor: 1, serviceWorkers: 'block', colorScheme: 'light',
  });
  const guest = scenario === 'guest' || ['01', 'demo'].includes(id);
  if (!guest) await context.addCookies([{ name: 'access_token', value: crypto.randomUUID(), url: origin }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2026-12-18T03:00:00Z'));
  const reply = fixtures(scenario);
  const events = [];
  const times = [];
  const errors = [];
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  let step = 'open';
  const target = () => page.url().slice(origin.length);
  const button = name => page.getByRole('button', { name, exact: true });
  const snap = async (suffix = '') => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(output, label + suffix + '.png'), animations: 'disabled' });
  };
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.request().isNavigationRequest()) events.push([step, 'document', r.url().slice(origin.length), r.status()]);
  });
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) {
      if (!['GET', 'HEAD'].includes(req.method())) {
        errors.push('Unexpected write outside /api');
        return route.abort();
      }
      return route.continue();
    }
    const resource = url.pathname.slice(4);
    const method = req.method();
    const multipart = req.headers()['content-type']?.startsWith('multipart/');
    const body = multipart ? Object.fromEntries((await new Response(req.postDataBuffer(), {
      headers: { 'content-type': req.headers()['content-type'] },
    }).formData())) : req.postDataJSON();
    const response = reply(resource, url.searchParams, method, body);
    if (!response.json) {
      errors.push('Unhandled ' + method + ' ' + resource);
      return route.abort();
    }
    const entry = [step, method, resource + url.search, response.status || 200];
    if (body) {
      if (body.segments) {
        try {
          assert.deepEqual(body.segments, [
            { start: 0, end: 10, text: 'Mở bảng đã chọn.' },
            { start: 10, end: 20, text: 'Đọc hàng đầu tiên.' },
          ]);
        } catch {
          errors.push('Transcript payload mismatch');
        }
      }
      entry.push(body.segments ? { segments: body.segments.map(({ start, end }) => ({ start, end, text: '…' })) }
        : body.settings ? { settings: { order_ttl_seconds: body.settings.order_ttl_seconds } }
        : { status: body.status });
      if (body.settings) {
        if (Object.keys(body.settings).length !== 1 || Object.keys(body).length !== 1) errors.push('Unexpected settings keys');
      } else if (Object.keys(body).length !== 1) errors.push('Unexpected payload keys');
    }
    events.push(entry);
    times.push(Date.now());
    if (method === 'PUT') await hold;
    await route.fulfill(response);
  });
  const isFlow = ['03', '09', '21'].includes(id) && width === 1440 && scenario === 'default';
  const calls = method => events.filter(e => e[1] === method);
  try {
    await page.goto(origin + pages[id], { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 3500 }).catch(async () => {
      await page.locator('body').filter({ hasText: /EduMind|404/ }).waitFor();
    });
    if (id === '15-edit') await expect(page.locator('input[name=name]')).toHaveValue('Giảng viên 01');
    if (scenario === 'guest') {
      await expect(page).toHaveURL(origin + '/login?redirect=' + encodeURIComponent(pages[id]));
    } else {
      await expect(page).toHaveURL(origin + (redirects[id] || pages[id]));
    }
    if (target().startsWith('/login')) await page.locator('input[type=email]').fill('');
    if (['demo', 'table'].includes(id) && scenario !== 'guest') await expect(page.getByText('404')).toBeVisible();
    if (scenario === 'denied' || scenario === 'error') await expect(button(scenario === 'denied' ? 'Thử lại ngay' : 'Thử lại')).toBeVisible();
    if (['10','11-edit','12','13-edit'].includes(id)) await page.waitForTimeout(1000);
    if (id === '03' && scenario === 'default') await expect(page.getByRole('checkbox', { name: /^Chọn khóa học/ })).toHaveCount(10);
    if (scenario === 'denied') await expect(page.locator('form')).toHaveCount(0);
    if (scenario === 'empty') await expect(page.getByRole('checkbox', { name: /^Chọn khóa học/ })).toHaveCount(0);
    await snap();
    if (isFlow || scenario === 'poll') {
      const openCount = calls('GET').length;
      const start = Date.now();
      step = 'idle';
      await sleep(11000);
      assert.equal(calls('GET').length, openCount + Number(scenario === 'poll'));
      if (scenario === 'poll') {
        step = 'terminal';
        await sleep(11000);
        assert.equal(calls('GET').length, 2);
        console.log('poll interval (ms)', times[1] - times[0]);
        assert.ok(times[1] - times[0] >= 9900 && times[1] - times[0] < 11000);
      }
      console.log(label, 'idle ms', Date.now() - start);
    }
    if (scenario === 'batch-error') {
      step = 'partial';
      const rows = page.getByRole('checkbox', { name: /^Chọn khóa học/ });
      await rows.nth(0).check();
      await rows.nth(1).check();
      await button('Ẩn hàng loạt').click();
      await button('Xác nhận ẩn (2)').click();
      await expect.poll(() => calls('PUT').length).toBe(2);
      release();
      await expect.poll(() => errors.length).toBe(1);
      assert.match(errors[0], /Máy chủ đang gặp sự cố/);
      errors.pop();
      events.push([step, 'unhandledRejection', 500]);
      await expect(page.getByRole('dialog')).toBeVisible();
      await snap('-pending');
    }
    if (isFlow && id === '03') {
      step = 'search';
      await page.getByPlaceholder('Tìm tên khóa học...').fill('1');
      await expect(page).toHaveURL(origin + '/courses?search=1');
      await page.waitForLoadState('networkidle');
      step = 'select';
      await page.getByRole('checkbox', { name: /^Chọn khóa học/ }).first().check();
      await snap('-selected');
      await button('Xóa hàng loạt').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(button('Xóa vĩnh viễn')).toHaveCount(0);
      await button('Hủy bỏ').click();
      await button('Ẩn hàng loạt').click();
      const confirm = button('Xác nhận ẩn (1)');
      assert.equal(calls('PUT').length, 0);
      step = 'hide';
      await confirm.click();
      await expect.poll(() => calls('PUT').length).toBe(1);
      events.push([step, 'confirmEnabled', await confirm.isEnabled()]);
      release();
      await expect(confirm).toBeHidden();
      await expect.poll(() => calls('GET').length).toBe(12);
      assert.equal(calls('DELETE').length, 0);
      assert.deepEqual(calls('PUT')[0].slice(2), ['/admin/courses/crs-01', 200, { status: 'hidden' }]);
    }
    if (isFlow && id === '09') {
      step = 'edit';
      const edit = button('Chỉnh sửa phụ đề');
      await edit.click();
      const save = button('Lưu thay đổi phụ đề');
      await expect(save).toBeDisabled();
      await page.getByTitle('Bấm để chỉnh sửa nội dung').first().click();
      await page.getByLabel('Nội dung lời thoại').fill('Mở bảng đã chọn.');
      await snap('-edit');
      await save.click();
      const confirm = button('Lưu & Đồng bộ');
      await expect(confirm).toBeVisible();
      assert.equal(calls('PUT').length, 0);
      step = 'save';
      await confirm.click();
      await expect.poll(() => calls('PUT').length).toBe(1);
      await expect(button('Đang lưu...')).toBeDisabled();
      release();
      await expect(edit).toBeVisible();
      await expect(page.getByText('Mở bảng đã chọn.', { exact: true }).filter({ visible: true }).first()).toBeVisible();
      await expect.poll(() => calls('GET').length).toBe(4);
    }
    if (isFlow && id === '21') {
      step = 'edit';
      const save = page.locator('form button[type=submit]');
      await expect(save).toBeDisabled();
      await page.getByRole('tab', { name: /Thanh toán/ }).click();
      const ttl = page.getByLabel('Thời gian chờ thanh toán');
      await expect(ttl).toHaveValue('15');
      await ttl.fill('0');
      await save.click();
      await expect(ttl).toHaveAttribute('aria-invalid', 'true');
      assert.equal(calls('PUT').length, 0);
      await ttl.fill('20');
      await snap('-edit');
      step = 'save';
      await save.click();
      await expect.poll(() => calls('PUT').length).toBe(1);
      await expect(save).toBeDisabled();
      await expect(ttl).toHaveAttribute('readonly', '');
      release();
      await expect.poll(() => calls('GET').length).toBe(2);
      await expect(ttl).toHaveValue('20');
      assert.deepEqual(calls('PUT')[0][4], { settings: { order_ttl_seconds: 1200 } });
    }
    if (isFlow) {
      await expect(page).toHaveURL(origin + (id === '03' ? '/courses?search=1' : pages[id]));
      assert.equal(calls('PUT').length, 1);
      assert.equal(calls('GET').length, { '03': 12, '09': 4, '21': 2 }[id]);
    }
    assert.deepEqual(errors, []);
    logs[label] = { url: target(), events };
    console.log(label, target());
  } catch (e) {
    console.error(label, target(), events, errors, (await page.locator('body').innerText()).slice(-600));
    throw e;
  } finally {
    release();
    await context.close();
  }
}

async function main() {
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3418'], { windowsHide: true });
  server.stderr.pipe(process.stderr);
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.stdout.on('data', data => { if (data.toString().includes('Ready')) resolve(); });
      server.on('exit', code => reject(new Error('Next exited ' + code)));
    });
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    console.log(browser.version());
    const cases = [['03'], ['09'], ['21'], ['08-pipeline', 'poll']];
    if (!process.argv.includes('--flows')) {
      for (const id of Object.keys(pages)) if (!cases.some(c => c[0] === id)) cases.push([id]);
      for (const id of ['root', 'alias', 'reports', 'table']) cases.push([id, 'guest']);
      for (const width of [1920, 1280, 1024, 768, 390]) cases.push(['03', 'default', width]);
      cases.push(['03', 'empty'], ['03', 'batch-error'], ['03', 'error'], ['18', 'partial'], ['21', 'denied'],
        ['09', 'default', 768], ['21', 'default', 390]);
    }
    for (let i = 0; i < cases.length; i += 4) {
      const results = await Promise.allSettled(cases.slice(i, i + 4).map(args => capture(browser, ...args)));
      for (const result of results) if (result.status === 'rejected') { console.error(result.reason.message); process.exitCode = 1; }
    }
    if (process.exitCode) throw new Error('Incomplete capture');
    fs.writeFileSync(path.join(output, 'requests.json'), JSON.stringify(logs, null, 2) + '\n');
    const expected = JSON.parse(fs.readFileSync(path.join(__dirname, 'before', 'requests.json'), 'utf8'));
    for (const id of ['03', '09', '21', '08-pipeline-poll']) {
      assert.deepEqual(logs[id], expected[id], 'Request or navigation drift: ' + id);
    }
  } finally {
    await browser?.close();
    server.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
