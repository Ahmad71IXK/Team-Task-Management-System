import { expect, test, type Page } from '@playwright/test'

async function login(page: Page, name: 'manager' | 'ada' | 'ben', path = '/dashboard') {
  await page.goto(path)
  await page.getByLabel('Email address').fill(name + '@example.test')
  await page.locator('input[name="password"]').fill(process.env.E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(path)
}

test('protects deep links, filters tasks and clears the manager session on logout', async ({ page }) => {
  await login(page, 'manager', '/tasks?status=TODO')
  await expect(page.getByLabel('Status', { exact: true })).toHaveValue('TODO')
  await page.getByLabel('Assignee').selectOption({ label: 'Ben' })
  await page.getByLabel('Priority').selectOption('HIGH')
  await page.getByLabel('Sort by').selectOption('deadline')
  await page.getByLabel('Reverse sort').click()
  await page.getByLabel('Find a task').fill('access')
  await page.getByLabel('Apply search').click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('link', { name: 'Test access form' }).click()
  await expect(page.getByRole('button', { name: 'Mark as done' })).toHaveCount(0)
  const link = new URL(page.url()).pathname
  await page.getByRole('link', { name: 'Back to tasks' }).click()
  await expect(page.getByLabel('Find a task')).toHaveValue('access')
  await expect(page.getByLabel('Sort by')).toHaveValue('deadline')
  await page.getByLabel('Sign out').click()
  await expect(page).toHaveURL('/login')
  await login(page, 'ada', link)
  await expect(page.getByRole('alert')).toContainText('unavailable')
  await expect(page.getByText('Test access form')).toHaveCount(0)
})

test('a refreshed session isolates fresh task results from the previous account', async ({ page }) => {
  const start = Date.now()
  await page.clock.setFixedTime(start)
  await login(page, 'manager')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  // Expire the session query's 15-second freshness window before caching the task list.
  await page.clock.setFixedTime(start + 16_000)
  await page.getByLabel('Search all tasks').fill('access form')
  await page.getByLabel('Search all tasks').press('Enter')
  const benTask = page.getByRole('link', { name: 'Test access form' })
  await expect(benTask).toBeVisible()

  // Replace the shared cookie without calling this tab's login or logout handlers.
  const result = await page.request.post('/api/auth/login', {
    headers: { Origin: new URL(page.url()).origin },
    data: { email: 'ada@example.test', password: process.env.E2E_PASSWORD },
  })
  expect(result.ok()).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Review access form' })).toBeVisible()
  await expect(benTask).toHaveCount(0)
})

test('a manager creates and edits a project, manages membership and assigns a task', async ({ page }) => {
  await login(page, 'manager', '/projects')
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Project name').fill('QA workspace')
  await dialog.getByRole('button', { name: 'Create project' }).click()
  await page.getByRole('button', { name: 'Edit project' }).click()
  await dialog.getByLabel('Description').fill('Prepare the release')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('paragraph').filter({ hasText: 'Prepare the release' })).toBeVisible()
  const projectPath = new URL(page.url()).pathname
  await page.getByRole('button', { name: 'New task' }).click()
  await expect(dialog.getByRole('button', { name: 'Create task' })).toBeDisabled()
  await expect(dialog.getByText(/Add a developer/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('combobox', { name: 'Developer' }).selectOption({ label: 'Ada' })
  await page.getByRole('button', { name: 'Add member' }).click()
  await expect(page.getByLabel('Remove Ada')).toBeVisible()
  await page.getByRole('button', { name: 'New task' }).click()
  await dialog.getByLabel('Task name').fill('Check release build')
  await dialog.getByLabel('Description').fill('Verify the new version')
  await expect(dialog.getByLabel('Assignee').locator('option')).toHaveCount(2)
  await dialog.getByLabel('Assignee').selectOption({ label: 'Ada' })
  await dialog.getByLabel('Deadline').fill('2030-01-25T10:30')
  await dialog.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByRole('heading', { name: 'Check release build' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit task' }).click()
  await dialog.getByLabel('Priority').selectOption('HIGH')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('High', { exact: true })).toBeVisible()
  await page.goto(projectPath)
  await page.getByLabel('Remove Ada').click()
  await expect(page.getByRole('link', { name: /View assigned tasks/ })).toBeVisible()
})

test('developers progress their own task and comment, only managers can reopen it', async ({ page }) => {
  await login(page, 'ada', '/tasks')
  await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'New task' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Draft release notes' }).click()
  await page.getByRole('button', { name: 'Start task' }).click()
  await page.getByRole('button', { name: 'Mark as done' }).click()
  await expect(page.locator('.event')).toHaveCount(2)
  await expect(page.locator('.event').first()).toContainText('Ada')
  await expect(page.getByRole('button', { name: 'Reopen task' })).toHaveCount(0)
  await page.getByLabel('Comment', { exact: true }).fill('Release notes are ready')
  await page.getByRole('button', { name: 'Post comment' }).click()
  await expect(page.locator('.comment')).toContainText('Release notes are ready')
  const taskPath = new URL(page.url()).pathname
  await page.getByLabel('Sign out').click()
  await expect(page).toHaveURL('/login')
  await login(page, 'manager', taskPath)
  await page.getByRole('button', { name: 'Reopen task' }).click()
  await expect(page.locator('.event')).toHaveCount(3)
  await expect(page.locator('.event').first()).toContainText('Manager')
  await expect(page.locator('.event').first()).toContainText('In Progress')
})

test('mobile dashboard links to overdue tasks and supports drawer navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, 'ben')
  await page.getByRole('link', { name: /Overdue/ }).first().click()
  await expect(page).toHaveURL('/tasks?overdue=true')
  await expect(page.getByRole('link', { name: 'Review invoices' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByLabel('Open navigation').click()
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'New project' })).toHaveCount(0)
})

test('pagination follows the API total and changing filters resets the page', async ({ page }) => {
  await login(page, 'manager', '/tasks')
  const origin = new URL(page.url()).origin
  const atlas = (await (await page.request.get('/api/projects')).json())
    .find((p: { name: string }) => p.name === 'Atlas')
  const project = await (await page.request.get('/api/projects/' + atlas.id)).json()
  for (let index = 0; index < 11; index++) {
    const result = await page.request.post('/api/tasks', {
      headers: { Origin: origin },
      data: {
        title: 'Pagination check ' + index, description: 'Test pagination',
        deadline: '2030-01-01T00:00:00Z', priority: 'LOW',
        projectId: project.id, assigneeId: project.members[0].id,
      },
    })
    expect(result.status()).toBe(201)
  }
  await page.getByLabel('Find a task').fill('Pagination check')
  await page.getByLabel('Apply search').click()
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page).toHaveURL(/page=2/)
  await page.getByLabel('Priority').selectOption('LOW')
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await expect(page).not.toHaveURL(/page=2/)
})
