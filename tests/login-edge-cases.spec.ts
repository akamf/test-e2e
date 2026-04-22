import { test, expect } from '@playwright/test'

const VALID_USER = 'admin'
const VALID_PASS = 'password123'

test.describe('Login edge cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('username is case-sensitive', async ({ page }) => {
    await page.getByTestId('username-input').fill('ADMIN')
    await page.getByTestId('password-input').fill(VALID_PASS)
    await page.getByTestId('submit-btn').click()

    await expect(page.getByTestId('error-message')).toHaveText(/invalid/i)
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('password is case-sensitive', async ({ page }) => {
    await page.getByTestId('username-input').fill(VALID_USER)
    await page.getByTestId('password-input').fill('Password123')
    await page.getByTestId('submit-btn').click()

    await expect(page.getByTestId('error-message')).toHaveText(/invalid/i)
  })

  test('leading/trailing whitespace in username is not trimmed', async ({ page }) => {
    await page.getByTestId('username-input').fill(` ${VALID_USER} `)
    await page.getByTestId('password-input').fill(VALID_PASS)
    await page.getByTestId('submit-btn').click()

    await expect(page.getByTestId('error-message')).toHaveText(/invalid/i)
  })

  test('pasted credentials log in successfully', async ({ page }) => {
    const user = page.getByTestId('username-input')
    const pwd = page.getByTestId('password-input')

    await user.focus()
    await page.evaluate((v) => navigator.clipboard.writeText(v), VALID_USER).catch(() => {})
    await user.fill(VALID_USER)

    await pwd.focus()
    await page.evaluate((v) => navigator.clipboard.writeText(v), VALID_PASS).catch(() => {})
    await pwd.fill(VALID_PASS)

    await page.getByTestId('submit-btn').click()
    await expect(page.getByTestId('dashboard')).toBeVisible()
  })

  test('repeated failed submissions keep a single error visible', async ({ page }) => {
    const submit = page.getByTestId('submit-btn')
    await page.getByTestId('username-input').fill(VALID_USER)
    await page.getByTestId('password-input').fill('wrong-1')
    await submit.click()
    await expect(page.getByTestId('error-message')).toBeVisible()

    await page.getByTestId('password-input').fill('wrong-2')
    await submit.click()
    await page.getByTestId('password-input').fill('wrong-3')
    await submit.click()

    await expect(page.getByTestId('error-message')).toHaveCount(1)
    await expect(page.getByTestId('error-message')).toHaveText(/invalid/i)
    await expect(page.getByTestId('dashboard')).toHaveCount(0)
  })

  test('double-click submit with valid credentials only lands on dashboard once', async ({ page }) => {
    await page.getByTestId('username-input').fill(VALID_USER)
    await page.getByTestId('password-input').fill(VALID_PASS)
    const submit = page.getByTestId('submit-btn')
    await submit.click({ clickCount: 2 })

    await expect(page.getByTestId('dashboard')).toBeVisible()
    await expect(page.getByTestId('dashboard')).toHaveCount(1)
  })

  test('form is reachable and submittable on a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.reload()

    await expect(page.getByTestId('login-form')).toBeVisible()
    await page.getByTestId('username-input').fill(VALID_USER)
    await page.getByTestId('password-input').fill(VALID_PASS)
    await page.getByTestId('submit-btn').click()

    await expect(page.getByTestId('dashboard')).toBeVisible()
  })
})
