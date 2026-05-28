# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: timer.spec.js >> Timer Pomodoro >> pausar timer mostra Continuar
- Location: tests\e2e\timer.spec.js:34:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForNavigation: Test timeout of 30000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- main [ref=e4]:
  - generic [ref=e6]:
    - generic [ref=e7]:
      - generic [ref=e8]: 🍅
      - heading "PomodoroFlow" [level=1] [ref=e9]
    - paragraph [ref=e10]: Cria a tua conta gratuita
    - generic [ref=e11]:
      - generic [ref=e12]:
        - generic [ref=e13]: Utilizador
        - textbox "nome_utilizador" [ref=e14]: user_3qpz3f
        - generic [ref=e15]: Letras, números, _ e - (3-60 caracteres)
      - generic [ref=e16]:
        - generic [ref=e17]: Email
        - textbox "email@exemplo.com" [ref=e18]: user_3qpz3f@test.com
      - generic [ref=e19]:
        - generic [ref=e20]: Palavra-passe
        - textbox "mínimo 6 caracteres" [ref=e21]: senha123
      - paragraph [ref=e22]: Login failed
      - button "Criar conta" [ref=e23] [cursor=pointer]
    - paragraph [ref=e24]:
      - text: Já tens conta?
      - link "Entrar" [ref=e25] [cursor=pointer]:
        - /url: "#/login"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | const BASE = 'http://localhost:5500'
  4  | const rand = () => Math.random().toString(36).slice(2, 8)
  5  | 
  6  | async function registerAndLogin(page) {
  7  |   const user = `user_${rand()}`
  8  |   await page.goto(`${BASE}/#/register`)
  9  |   await page.fill('input[autocomplete="username"]', user)
  10 |   await page.fill('input[autocomplete="email"]', `${user}@test.com`)
  11 |   await page.fill('input[autocomplete="new-password"]', 'senha123')
  12 |   await Promise.all([
> 13 |     page.waitForNavigation({ url: /dashboard/ }),
     |          ^ Error: page.waitForNavigation: Test timeout of 30000ms exceeded.
  14 |     page.click('button[type="submit"]')
  15 |   ])
  16 |   return user
  17 | }
  18 | 
  19 | test.describe('Timer Pomodoro', () => {
  20 |   test('página do timer carrega com display 25:00', async ({ page }) => {
  21 |     await registerAndLogin(page)
  22 |     await page.goto(`${BASE}/#/pomodoro`)
  23 |     await expect(page.locator('.timer-time')).toHaveText('25:00', { timeout: 5000 })
  24 |   })
  25 | 
  26 |   test('iniciar timer muda botão para Pausar', async ({ page }) => {
  27 |     await registerAndLogin(page)
  28 |     await page.goto(`${BASE}/#/pomodoro`)
  29 |     await expect(page.locator('.pomo-btn-main')).toBeVisible()
  30 |     await page.click('.pomo-btn-main')
  31 |     await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
  32 |   })
  33 | 
  34 |   test('pausar timer mostra Continuar', async ({ page }) => {
  35 |     await registerAndLogin(page)
  36 |     await page.goto(`${BASE}/#/pomodoro`)
  37 |     await page.click('.pomo-btn-main')  // start
  38 |     await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
  39 |     await page.click('.pomo-btn-main')  // pause
  40 |     await expect(page.locator('.pomo-btn-main')).toContainText('Continuar', { timeout: 3000 })
  41 |   })
  42 | 
  43 |   test('atalho de teclado Espaço inicia/pausa timer', async ({ page }) => {
  44 |     await registerAndLogin(page)
  45 |     await page.goto(`${BASE}/#/pomodoro`)
  46 |     await expect(page.locator('.pomo-container')).toBeVisible()
  47 |     // Click body to ensure focus
  48 |     await page.locator('.pomo-container').click({ position: { x: 10, y: 10 } })
  49 |     await page.keyboard.press('Space')
  50 |     await expect(page.locator('.pomo-btn-main')).toContainText('Pausar', { timeout: 3000 })
  51 |     await page.keyboard.press('Space')
  52 |     await expect(page.locator('.pomo-btn-main')).toContainText('Continuar', { timeout: 3000 })
  53 |   })
  54 | 
  55 |   test('trocar modo para Pausa Curta muda display para 05:00', async ({ page }) => {
  56 |     await registerAndLogin(page)
  57 |     await page.goto(`${BASE}/#/pomodoro`)
  58 |     await page.click('.pomo-tab:has-text("Pausa Curta")')
  59 |     await expect(page.locator('.timer-time')).toHaveText('05:00', { timeout: 3000 })
  60 |   })
  61 | })
  62 | 
```