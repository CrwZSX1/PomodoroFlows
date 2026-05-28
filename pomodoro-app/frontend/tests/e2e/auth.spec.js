import { test, expect } from '@playwright/test'

const BASE = 'http://localhost:5500'
const rand = () => Math.random().toString(36).slice(2, 8)

test.describe('Autenticação', () => {
  test('registo de conta nova e redirect para dashboard', async ({ page }) => {
    const user = `user_${rand()}`
    await page.goto(`${BASE}/#/register`)
    await page.fill('input[autocomplete="username"]', user)
    await page.fill('input[autocomplete="email"]', `${user}@test.com`)
    await page.fill('input[autocomplete="new-password"]', 'senha123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })
  })

  test('login com credenciais válidas', async ({ page }) => {
    const user = `user_${rand()}`

    // Register
    await page.goto(`${BASE}/#/register`)
    await page.fill('input[autocomplete="username"]', user)
    await page.fill('input[autocomplete="email"]', `${user}@test.com`)
    await page.fill('input[autocomplete="new-password"]', 'senha123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })

    // Logout
    await page.click('button:has-text("Sair")')
    await expect(page).toHaveURL(/login/, { timeout: 5000 })

    // Login
    await page.fill('input[autocomplete="username"]', user)
    await page.fill('input[autocomplete="current-password"]', 'senha123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })
  })

  test('login com credenciais inválidas mostra erro', async ({ page }) => {
    await page.goto(`${BASE}/#/login`)
    await page.fill('input[autocomplete="username"]', 'naoexiste')
    await page.fill('input[autocomplete="current-password"]', 'errada')
    await page.click('button[type="submit"]')
    await expect(page.locator('.error-msg')).toBeVisible({ timeout: 5000 })
  })

  test('rota protegida redireciona para login sem sessão', async ({ page }) => {
    await page.goto(`${BASE}/#/dashboard`)
    await expect(page).toHaveURL(/login/)
  })
})
