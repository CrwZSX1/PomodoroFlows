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

async function createBoard(page, name) {
  page.once('dialog', d => d.accept(name))
  await page.click('button:has-text("+ Novo Quadro")')
  await expect(page).toHaveURL(/board\/\d+/, { timeout: 8000 })
}

test.describe('Quadro Kanban', () => {
  test('criar quadro via dashboard e navegar para ele', async ({ page }) => {
    await registerAndLogin(page)
    const boardName = `Quadro ${rand()}`
    await createBoard(page, boardName)
    await expect(page.locator('h2')).toContainText(boardName)
  })

  test('quadro novo tem 3 colunas padrão', async ({ page }) => {
    await registerAndLogin(page)
    await createBoard(page, `Quadro ${rand()}`)
    await expect(page.locator('.kanban-col')).toHaveCount(3)
  })

  test('criar tarefa numa coluna', async ({ page }) => {
    await registerAndLogin(page)
    await createBoard(page, `Quadro ${rand()}`)
    await page.click('.add-task-btn >> nth=0')
    await page.fill('input[placeholder="O que precisas de fazer?"]', 'Tarefa de teste')
    await page.click('.modal-footer .btn-primary')
    await expect(page.locator('.task-title:has-text("Tarefa de teste")')).toBeVisible({ timeout: 5000 })
  })

  test('atalho N abre modal de nova tarefa', async ({ page }) => {
    await registerAndLogin(page)
    await createBoard(page, `Quadro ${rand()}`)
    // Ensure page body has focus before keyboard shortcut
    await page.locator('.board-page').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('n')
    await expect(page.locator('.modal-header h3:has-text("Nova Tarefa")')).toBeVisible({ timeout: 5000 })
  })

  test('Escape fecha modal', async ({ page }) => {
    await registerAndLogin(page)
    await createBoard(page, `Quadro ${rand()}`)
    // Open via button instead of hotkey (more reliable)
    await page.click('.add-task-btn >> nth=0')
    await expect(page.locator('.modal')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.modal')).not.toBeVisible({ timeout: 3000 })
  })
})
