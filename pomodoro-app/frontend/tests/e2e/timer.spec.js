import { test, expect } from '@playwright/test'

const BASE = 'http://localhost:5500'
const rand = () => Math.random().toString(36).slice(2, 8)

async function registerAndLogin(page) {
  const user = `user_${rand()}`
  await page.goto(`${BASE}/#/register`)
  await page.fill('input[autocomplete="username"]', user)
  await page.fill('input[autocomplete="email"]', `${user}@test.com`)
  await page.fill('input[autocomplete="new-password"]', 'senha123')
  await Promise.all([
    page.waitForNavigation({ url: /dashboard/ }),
    page.click('button[type="submit"]')
  ])
  return user
}

test.describe('Timer Pomodoro', () => {
  test('página do timer carrega com display 25:00', async ({ page }) => {
    await registerAndLogin(page)
    await page.goto(`${BASE}/#/pomodoro`)
    await expect(page.locator('.timer-time')).toHaveText('25:00', { timeout: 5000 })
  })

  test('iniciar timer muda botão para Pausar', async ({ page }) => {
    await registerAndLogin(page)
    await page.goto(`${BASE}/#/pomodoro`)
    await expect(page.locator('.pomo-btn-main')).toBeVisible()
    await page.click('.pomo-btn-main')
    await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
  })

  test('pausar timer mostra Continuar', async ({ page }) => {
    await registerAndLogin(page)
    await page.goto(`${BASE}/#/pomodoro`)
    await page.click('.pomo-btn-main')  // start
    await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
    await page.click('.pomo-btn-main')  // pause
    await expect(page.locator('.pomo-btn-main')).toContainText('Continuar', { timeout: 3000 })
  })

  test('atalho de teclado Espaço inicia/pausa timer', async ({ page }) => {
    await registerAndLogin(page)
    await page.goto(`${BASE}/#/pomodoro`)
    await expect(page.locator('.pomo-container')).toBeVisible()
    // Click body to ensure focus
    await page.locator('.pomo-container').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('Space')
    await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
    await page.keyboard.press('Space')
    await expect(page.locator('.pomo-btn-main')).toContainText('Continuar', { timeout: 3000 })
  })

  test('trocar modo para Pausa Curta muda display para 05:00', async ({ page }) => {
    await registerAndLogin(page)
    await page.goto(`${BASE}/#/pomodoro`)
    await page.click('.pomo-tab:has-text("Pausa Curta")')
    await expect(page.locator('.timer-time')).toHaveText('05:00', { timeout: 3000 })
  })
})
