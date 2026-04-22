import { test, expect, type Page } from '@playwright/test'

const VALID_USER = 'admin'
const VALID_PASS = 'password123'

async function fillCredentials(page: Page, user: string, pass: string) {
  await page.getByTestId('username-input').fill(user)
  await page.getByTestId('password-input').fill(pass)
}

test.describe('Login flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the login form with all expected controls', async ({ page }) => {
    await expect(page).toHaveTitle(/Login/i)
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible()
    await expect(page.getByTestId('login-form')).toBeVisible()
    await expect(page.getByTestId('username-input')).toBeVisible()
    await expect(page.getByTestId('password-input')).toBeVisible()
    await expect(page.getByTestId('submit-btn')).toBeVisible()
    await expect(page.getByTestId('error-message')).toHaveCount(0)
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('password input is masked', async ({ page }) => {
    const pwd = page.getByTestId('password-input')
    await expect(pwd).toHaveAttribute('type', 'password')
  })

  test('submitting empty form shows a required-fields error', async ({ page }) => {
    await page.getByTestId('submit-btn').click()
    const error = page.getByTestId('error-message')
    await expect(error).toBeVisible()
    await expect(error).toHaveText(/required/i)
    await expect(error).toHaveAttribute('role', 'alert')
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('submitting only username shows a required-fields error', async ({ page }) => {
    await page.getByTestId('username-input').fill(VALID_USER)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('error-message')).toHaveText(/required/i)
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('wrong password shows invalid credentials error', async ({ page }) => {
    await fillCredentials(page, VALID_USER, 'nope')
    await page.getByTestId('submit-btn').click()
    const error = page.getByTestId('error-message')
    await expect(error).toBeVisible()
    await expect(error).toHaveText(/invalid username or password/i)
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('wrong username shows invalid credentials error', async ({ page }) => {
    await fillCredentials(page, 'nobody', VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('error-message')).toHaveText(/invalid/i)
  })

  test('error clears after a successful login following a failed attempt', async ({ page }) => {
    await fillCredentials(page, VALID_USER, 'wrong')
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('error-message')).toBeVisible()

    await page.getByTestId('password-input').fill(VALID_PASS)
    await page.getByTestId('submit-btn').click()

    await expect(page.getByTestId('dashboard')).toBeVisible()
    await expect(page.getByTestId('error-message')).toHaveCount(0)
  })

  test('happy path: valid credentials land on the dashboard', async ({ page }) => {
    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('submit-btn').click()

    const dashboard = page.getByTestId('dashboard')
    await expect(dashboard).toBeVisible()
    await expect(dashboard).toContainText(`Welcome, ${VALID_USER}!`)
    await expect(page.getByTestId('logout-btn')).toBeVisible()
    await expect(page.getByTestId('login-form')).toHaveCount(0)
  })

  test('submits via Enter key from the password field', async ({ page }) => {
    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('password-input').press('Enter')
    await expect(page.getByTestId('dashboard')).toBeVisible()
  })

  test('tab order flows username → password → submit', async ({ page }) => {
    await page.getByTestId('username-input').focus()
    await expect(page.getByTestId('username-input')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('password-input')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('submit-btn')).toBeFocused()
  })

  test('logout returns to the login form and clears fields', async ({ page }) => {
    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()

    await page.getByTestId('logout-btn').click()

    await expect(page.getByTestId('login-form')).toBeVisible()
    await expect(page.getByTestId('username-input')).toHaveValue('')
    await expect(page.getByTestId('password-input')).toHaveValue('')
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('reload after login returns user to the login form (no persistence)', async ({ page }) => {
    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()

    await page.reload()

    await expect(page.getByTestId('login-form')).toBeVisible()
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('full journey: failed login → successful login → logout → re-login', async ({ page }, testInfo) => {
    await testInfo.attach('step-1-initial', {
      body: await page.screenshot(),
      contentType: 'image/png',
    })

    await fillCredentials(page, VALID_USER, 'bad-pass')
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('error-message')).toBeVisible()
    await testInfo.attach('step-2-error', {
      body: await page.screenshot(),
      contentType: 'image/png',
    })

    await page.getByTestId('password-input').fill(VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()
    await testInfo.attach('step-3-dashboard', {
      body: await page.screenshot(),
      contentType: 'image/png',
    })

    await page.getByTestId('logout-btn').click()
    await expect(page.getByTestId('login-form')).toBeVisible()

    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()
    await testInfo.attach('step-4-relogin', {
      body: await page.screenshot(),
      contentType: 'image/png',
    })
  })

  test('has no console errors during a successful login', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
    })

    await page.goto('/')
    await fillCredentials(page, VALID_USER, VALID_PASS)
    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()

    expect(errors).toEqual([])
  })
})
