import 'dotenv/config';

import { chromium, errors, type Page } from 'playwright';
import {
  clickFirstAvailable,
  delay,
  EmailSender,
  FAILED,
  loadBaseConfig,
  loadEmailConfig,
  login,
  openKelaskuMenu,
  PdfReport,
  readEnv,
  takeScreenshot,
  TestResult,
  waitForSpinnerToDisappear,
  type BaseTestConfig,
} from './automation_shared.js';

type TestConfig = BaseTestConfig & {
  infoText: string;
};

async function runKelaskuInfoEditTest(config: TestConfig): Promise<TestResult> {
  const result = new TestResult();
  const browser = await chromium.launch({ headless: config.headless });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await login(page, config, result);
    await editKelaskuInfo(page, config, result);
    await delay(config.waitAfterActionMs);
    await takeScreenshot(page, config.screenshotPath);
  } finally {
    await context.close();
    await browser.close();
  }

  return result;
}

async function editKelaskuInfo(page: Page, config: TestConfig, result: TestResult): Promise<void> {
  try {
    await waitForSpinnerToDisappear(page, config, result);
    await openKelaskuMenu(page, config, result);

    await dumpKelaskuButtons(page, result, 'before edit click');
    await openEditInfoForm(page, config, result);
    await fillRichTextArea(page, config, result);

    await page.getByRole('button', { name: 'Ubah Info' }).click({ timeout: config.timeoutMs });
    result.addLog("Clicked on 'Ubah Info' button.");
  } catch (error) {
    if (error instanceof errors.TimeoutError) {
      result.addLog('Failed to complete Kelasku info edit steps.', FAILED);
    }
    throw error;
  }
}

async function openEditInfoForm(page: Page, config: TestConfig, result: TestResult): Promise<void> {
  const editSelectors = [
    ['edit SVG data-src', page.locator('svg[data-src="/static/media/edit-3-o.3e0954cb.svg"]').first()],
    ['button containing edit SVG data-src', page.locator('button:has(svg[data-src="/static/media/edit-3-o.3e0954cb.svg"])').first()],
    ['Kelasku info pencil CSS', page.locator('#root > div > section > section > main > div > div:nth-child(2) > div > div:nth-child(1) > div:nth-child(3) > div > div:nth-child(1) > span > span:nth-child(2) > button:nth-child(1) > span > div > div > svg')],
    ["button role 'edit'", page.getByRole('button', { name: 'edit' })],
    ["button role 'pencil'", page.getByRole('button', { name: 'pencil' })],
    ["button role 'form'", page.getByRole('button', { name: 'form' })],
    ['Ant Design edit icon', page.locator('button:has(.anticon-edit)').first()],
    ['Ant Design form icon', page.locator('button:has(.anticon-form)').first()],
    ['SVG edit icon', page.locator("button:has(svg[data-icon='edit'])").first()],
    ['SVG form icon', page.locator("button:has(svg[data-icon='form'])").first()],
  ] as const;

  try {
    await clickFirstAvailable([...editSelectors], config.timeoutMs);
    result.addLog('Clicked on edit/pencil button.');
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    result.addLog('Edit button not found. Opening class detail first.');
    await openClassDetail(page, config, result);
    await dumpKelaskuButtons(page, result, 'after class detail opened');
    await clickFirstAvailable([...editSelectors], config.timeoutMs);
    result.addLog('Clicked on edit/pencil button after opening class detail.');
  }

  await delay(2000);
  result.addLog('Waited for edit form to open.');
  await dumpEditFields(page, result);
}

async function openClassDetail(page: Page, config: TestConfig, result: TestResult): Promise<void> {
  const detailSelectors = [
    ['open icon image', page.locator('button:has(img[alt="open-icon"])').first()],
    ['open icon img', page.locator('img[alt="open-icon"]').first()],
    ['first non-disabled right button', page.locator('button:not([disabled]):has(.bi-chevron-right)').first()],
    ['pagination right', page.locator("button:not([disabled]):has(svg[data-icon='right'])").first()],
  ] as const;

  await clickFirstAvailable([...detailSelectors], config.timeoutMs);
  result.addLog('Clicked on class detail/open button.');
  await delay(3000);
  result.addLog('Waited for class detail page to load.');
  await enterClassIfNeeded(page, config, result);
}

async function enterClassIfNeeded(page: Page, config: TestConfig, result: TestResult): Promise<void> {
  const enterClassButton = page.getByRole('button', { name: 'Masuk' });

  if ((await enterClassButton.count()) === 0) {
    result.addLog("No 'Masuk' button found after class detail opened. Continuing.");
    return;
  }

  await enterClassButton.first().click({ timeout: config.timeoutMs });
  result.addLog("Clicked on 'Masuk' button in class detail.");
  await page.waitForLoadState('networkidle', { timeout: config.timeoutMs }).catch(() => undefined);
  await delay(3000);
  result.addLog('Waited for class workspace to load.');
}

async function fillRichTextArea(page: Page, config: TestConfig, result: TestResult): Promise<void> {
  const iframeTitles = await page.locator('iframe').evaluateAll((iframes) =>
    iframes.map((iframe, index) => ({ index, title: iframe.getAttribute('title'), src: iframe.getAttribute('src') })),
  );
  console.log(`DEBUG: Iframes found: ${JSON.stringify(iframeTitles)}`);

  const frameSelectors = [
    ['iframe[title="Rich Text Area"]', page.frameLocator('iframe[title="Rich Text Area"]')],
    ['iframe[title*="Rich Text"]', page.frameLocator('iframe[title*="Rich Text"]')],
    ['first iframe', page.frameLocator('iframe').first()],
  ] as const;

  let lastError: unknown;
  for (const [selectorName, frame] of frameSelectors) {
    try {
      await frame.locator('html').click({ timeout: config.timeoutMs });
      await frame.locator('body').fill(config.infoText, { timeout: config.timeoutMs });
      result.addLog(`Filled '${config.infoText}' into Rich Text Area using ${selectorName}.`);
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError ?? new Error('Rich Text Area iframe not found.');
}

async function dumpKelaskuButtons(page: Page, result: TestResult, label: string): Promise<void> {
  const buttons = await page.locator('button').evaluateAll((buttonElements) =>
    buttonElements.map((button, index) => ({
      index,
      text: (button as HTMLButtonElement).innerText,
      ariaLabel: button.getAttribute('aria-label'),
      title: button.getAttribute('title'),
      className: button.className,
      html: button.outerHTML.slice(0, 500),
    })),
  );

  console.log(`DEBUG: Buttons found ${label}:`);
  buttons.forEach((button) => console.log(button));
  result.addLog(`Dumped ${buttons.length} buttons ${label} for selector debugging.`);
}

async function dumpEditFields(page: Page, result: TestResult): Promise<void> {
  const fields = await page.evaluate(() => ({
    iframes: [...document.querySelectorAll('iframe')].map((el, index) => ({ index, title: el.getAttribute('title'), src: el.getAttribute('src'), html: el.outerHTML.slice(0, 300) })),
    inputs: [...document.querySelectorAll('input')].map((el, index) => ({ index, type: el.getAttribute('type'), placeholder: el.getAttribute('placeholder'), value: el.value, className: el.className, html: el.outerHTML.slice(0, 300) })),
    textareas: [...document.querySelectorAll('textarea')].map((el, index) => ({ index, placeholder: el.getAttribute('placeholder'), value: el.value, className: el.className, html: el.outerHTML.slice(0, 300) })),
    contenteditable: [...document.querySelectorAll('[contenteditable="true"]')].map((el, index) => ({ index, text: (el as HTMLElement).innerText, className: el.className, html: el.outerHTML.slice(0, 300) })),
    buttons: [...document.querySelectorAll('button')].map((el, index) => ({ index, text: el.innerText, ariaLabel: el.getAttribute('aria-label'), className: el.className, html: el.outerHTML.slice(0, 300) })),
  }));

  console.log('DEBUG: Edit form fields found:');
  console.log(fields);
  result.addLog('Dumped edit form fields for selector debugging.');
}

async function main(): Promise<void> {
  const baseConfig = loadBaseConfig('screenshot3_kelasku_info_edit.png', 'test_report_kelasku_info_edit.pdf');
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const config: TestConfig = {
    ...baseConfig,
    infoText: readEnv('KELASKU_EDIT_INFO_TEXT', `Test Edit ${timestamp}`),
  };
  let result: TestResult;

  try {
    result = await runKelaskuInfoEditTest(config);
  } catch (error) {
    console.error(`Test stopped because required step failed: ${String(error)}`);
    result = new TestResult();
    result.addLog('Test stopped because required step failed.', FAILED);
  }

  await new PdfReport(
    'Kelasku Info Edit Test Report',
    'TS003 Kelasku Info Edit',
    'TS003 Kelasku Info Edit Test Result',
    'Automated validation for editing Kelasku info, including login, Kelasku navigation, edit form opening, rich text update, submit action, and evidence capture.',
  ).generate(result, config.screenshotPath, config.reportPath);
  await new EmailSender(loadEmailConfig()).sendAttachment(config.reportPath);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
