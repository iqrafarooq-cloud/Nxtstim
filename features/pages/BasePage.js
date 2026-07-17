/**
 * BasePage — common page actions reused by every Page Object.
 * Keeps individual page classes focused on their own selectors.
 */
class BasePage {
  constructor(page) {
    this.page = page;
  }

  async navigate(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  }

  async getCurrentUrl() {
    return this.page.url();
  }

  async getTitle() {
    return this.page.title();
  }

  async waitForSelector(locator, options = { state: 'visible', timeout: 10000 }) {
    await locator.waitFor(options);
  }

  async type(locator, value) {
    await locator.fill('');
    await locator.fill(String(value));
  }

  async click(locator) {
    await locator.click();
  }

  async isVisible(locator) {
    try {
      return await locator.isVisible();
    } catch {
      return false;
    }
  }

  async getText(locator) {
    return (await locator.textContent())?.trim() ?? '';
  }
}

module.exports = { BasePage };
