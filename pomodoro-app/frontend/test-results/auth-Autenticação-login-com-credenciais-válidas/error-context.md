# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.js >> Autenticação >> login com credenciais válidas
- Location: tests\e2e\auth.spec.js:17:3

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /dashboard/
Received string:  "http://localhost:5500/#/login"
Timeout: 8000ms

Call log:
  - Expect "toHaveURL" with timeout 8000ms
    20 × unexpected value "http://localhost:5500/#/login"

```

```yaml
- main:
  - text: 🍅
  - heading "PomodoroFlow" [level=1]
  - paragraph: Bem-vindo de volta
  - text: Utilizador
  - textbox "nome_utilizador": user_zjuvbv
  - text: Palavra-passe
  - textbox "••••••••": senha123
  - paragraph: Login failed
  - button "Entrar"
  - paragraph:
    - text: Não tens conta?
    - link "Criar conta":
      - /url: "#/register"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | const BASE = 'http://localhost:5500'
  4  | const rand = () => Math.random().toString(36).slice(2, 8)
  5  | 
  6  | test.describe('Autenticação', () => {
  7  |   test('registo de conta nova e redirect para dashboard', async ({ page }) => {
  8  |     const user = `user_${rand()}`
  9  |     await page.goto(`${BASE}/#/register`)
  10 |     await page.fill('input[autocomplete="username"]', user)
  11 |     await page.fill('input[autocomplete="email"]', `${user}@test.com`)
  12 |     await page.fill('input[autocomplete="new-password"]', 'senha123')
  13 |     await page.click('button[type="submit"]')
  14 |     await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })
  15 |   })
  16 | 
  17 |   test('login com credenciais válidas', async ({ page }) => {
  18 |     const user = `user_${rand()}`
  19 | 
  20 |     // Register
  21 |     await page.goto(`${BASE}/#/register`)
  22 |     await page.fill('input[autocomplete="username"]', user)
  23 |     await page.fill('input[autocomplete="email"]', `${user}@test.com`)
  24 |     await page.fill('input[autocomplete="new-password"]', 'senha123')
  25 |     await page.click('button[type="submit"]')
  26 |     await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })
  27 | 
  28 |     // Logout
  29 |     await page.click('button:has-text("Sair")')
  30 |     await expect(page).toHaveURL(/login/, { timeout: 5000 })
  31 | 
  32 |     // Login
  33 |     await page.fill('input[autocomplete="username"]', user)
  34 |     await page.fill('input[autocomplete="current-password"]', 'senha123')
  35 |     await page.click('button[type="submit"]')
> 36 |     await expect(page).toHaveURL(/dashboard/, { timeout: 8000 })
     |                        ^ Error: expect(page).toHaveURL(expected) failed
  37 |   })
  38 | 
  39 |   test('login com credenciais inválidas mostra erro', async ({ page }) => {
  40 |     await page.goto(`${BASE}/#/login`)
  41 |     await page.fill('input[autocomplete="username"]', 'naoexiste')
  42 |     await page.fill('input[autocomplete="current-password"]', 'errada')
  43 |     await page.click('button[type="submit"]')
  44 |     await expect(page.locator('.error-msg')).toBeVisible({ timeout: 5000 })
  45 |   })
  46 | 
  47 |   test('rota protegida redireciona para login sem sessão', async ({ page }) => {
  48 |     await page.goto(`${BASE}/#/dashboard`)
  49 |     await expect(page).toHaveURL(/login/)
  50 |   })
  51 | })
  52 | 
```