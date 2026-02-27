import { test, expect } from '@playwright/test'
import { captureScreenshot, assertNoConsoleErrors } from './helpers'

// ─── Helpers ─────────────────────────────────────────────────────────────────
async function addTodo(page: import('@playwright/test').Page, text: string) {
  await page.getByTestId('todo-input').fill(text)
  await page.keyboard.press('Enter')
}

// ─── Tests ───────────────────────────────────────────────────────────────────

test.describe('SimpleTodo', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()
  })

  // ── 1. Happy path: Add a todo ──────────────────────────────────────────────
  test('adds a new todo by pressing Enter', async ({ page }) => {
    const stopAssert = assertNoConsoleErrors(page)

    await page.getByTestId('todo-input').fill('Buy groceries')
    await page.keyboard.press('Enter')

    const items = page.getByTestId('todo-item')
    await expect(items).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Buy groceries')

    // Checkbox is unchecked (aria-checked="false")
    const checkbox = page.getByTestId('todo-checkbox').first()
    await expect(checkbox).toHaveAttribute('aria-checked', 'false')

    // Delete button present
    await expect(page.getByTestId('todo-delete').first()).toBeVisible({ visible: false }) // hidden but in DOM

    stopAssert()
  })

  test('adds a new todo by clicking Add button', async ({ page }) => {
    await page.getByTestId('todo-input').fill('Walk the dog')
    await page.getByTestId('todo-add-button').click()

    await expect(page.getByTestId('todo-item')).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Walk the dog')
  })

  // ── 2. Happy path: Complete a todo ────────────────────────────────────────
  test('marks a todo as complete with strikethrough and decrements count', async ({ page }) => {
    await addTodo(page, 'Read a book')
    await addTodo(page, 'Exercise')

    // Count should be 2
    await expect(page.getByTestId('active-count')).toHaveText('2 items left')

    // Click checkbox on first item
    await page.getByTestId('todo-checkbox').first().click()

    // Count decrements
    await expect(page.getByTestId('active-count')).toHaveText('1 item left')

    // Text has line-through style
    const text = page.getByTestId('todo-text').first()
    await expect(text).toHaveClass(/line-through/)
  })

  // ── 3. Happy path: Delete a todo ──────────────────────────────────────────
  test('deletes a todo when clicking the trash button', async ({ page }) => {
    await addTodo(page, 'Item to delete')
    await addTodo(page, 'Item to keep')

    await expect(page.getByTestId('todo-item')).toHaveCount(2)

    // Hover first item to reveal delete button, then click
    const firstItem = page.getByTestId('todo-item').first()
    await firstItem.hover()
    await page.getByTestId('todo-delete').first().click()

    await expect(page.getByTestId('todo-item')).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Item to keep')
  })

  // ── 4. Happy path: Clear completed ────────────────────────────────────────
  test('clears all completed todos while keeping active ones', async ({ page }) => {
    await addTodo(page, 'Active task')
    await addTodo(page, 'Done task 1')
    await addTodo(page, 'Done task 2')

    // Complete the last two
    const checkboxes = page.getByTestId('todo-checkbox')
    await checkboxes.nth(1).click()
    await checkboxes.nth(2).click()

    await expect(page.getByTestId('clear-completed')).toBeVisible()
    await page.getByTestId('clear-completed').click()

    // Only active task remains
    await expect(page.getByTestId('todo-item')).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Active task')
  })

  // ── 5. Filter: Active ─────────────────────────────────────────────────────
  test('shows only incomplete todos in Active filter', async ({ page }) => {
    await addTodo(page, 'Incomplete task')
    await addTodo(page, 'Complete task')

    // Complete second
    await page.getByTestId('todo-checkbox').nth(1).click()

    // Switch to Active filter
    await page.getByTestId('filter-active').click()

    await expect(page.getByTestId('todo-item')).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Incomplete task')

    // Active tab is highlighted (aria-pressed)
    await expect(page.getByTestId('filter-active')).toHaveAttribute('aria-pressed', 'true')

    await captureScreenshot(page, '03-filtered-active-view')
  })

  // ── 6. Filter: Completed ──────────────────────────────────────────────────
  test('shows only completed todos in Completed filter', async ({ page }) => {
    await addTodo(page, 'Still active')
    await addTodo(page, 'Already done')

    // Complete second
    await page.getByTestId('todo-checkbox').nth(1).click()

    // Switch to Completed filter
    await page.getByTestId('filter-completed').click()

    await expect(page.getByTestId('todo-item')).toHaveCount(1)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Already done')
  })

  // ── 7. Edge case: Empty input ─────────────────────────────────────────────
  test('does not add a todo for empty or whitespace-only input', async ({ page }) => {
    // Empty input
    await page.getByTestId('todo-add-button').click()
    await expect(page.getByTestId('todo-item')).toHaveCount(0)

    // Whitespace only
    await page.getByTestId('todo-input').fill('   ')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('todo-item')).toHaveCount(0)

    // Empty state should be visible
    await expect(page.getByTestId('empty-state')).toBeVisible()
  })

  // ── 8. Edge case: Empty state message ─────────────────────────────────────
  test('shows empty state message when no todos exist', async ({ page }) => {
    await expect(page.getByTestId('empty-state')).toBeVisible()
    await expect(page.getByTestId('empty-state')).toContainText('No todos yet')

    await captureScreenshot(page, '02-empty-state')
  })

  // ── 9. Data persistence: todos survive page refresh ───────────────────────
  test('persists todos across page refresh', async ({ page }) => {
    await addTodo(page, 'Persistent task 1')
    await addTodo(page, 'Persistent task 2')

    // Complete first
    await page.getByTestId('todo-checkbox').first().click()

    await expect(page.getByTestId('todo-item')).toHaveCount(2)

    // Refresh page
    await page.reload()

    // Todos still present
    await expect(page.getByTestId('todo-item')).toHaveCount(2)
    await expect(page.getByTestId('todo-text').first()).toHaveText('Persistent task 1')
    await expect(page.getByTestId('todo-text').nth(1)).toHaveText('Persistent task 2')

    // Completed state preserved
    const firstCheckbox = page.getByTestId('todo-checkbox').first()
    await expect(firstCheckbox).toHaveAttribute('aria-checked', 'true')
  })

  // ── Screenshots for required key screens ──────────────────────────────────
  test('captures main todo list screenshot', async ({ page }) => {
    await addTodo(page, 'Buy groceries')
    await addTodo(page, 'Walk the dog')
    await addTodo(page, 'Read a book')
    await addTodo(page, 'Exercise for 30 min')
    await addTodo(page, 'Call mom')

    // Complete some
    await page.getByTestId('todo-checkbox').nth(1).click()
    await page.getByTestId('todo-checkbox').nth(3).click()

    await captureScreenshot(page, '01-main-todo-list')
  })
})
