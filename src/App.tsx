import { useState, useEffect, useCallback, useRef } from 'react'

// ─── Types ─────────────────────────────────────────────────────────────────
interface Todo {
  id: string
  text: string
  completed: boolean
  createdAt: string
}

type Filter = 'all' | 'active' | 'completed'

const STORAGE_KEY = 'simpleTodo_todos'

// ─── Helpers ────────────────────────────────────────────────────────────────
function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as Todo[]
  } catch (err) {
    console.error('Failed to load todos from localStorage:', err)
    return []
  }
}

function saveTodos(todos: Todo[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  } catch (err) {
    console.error('Failed to save todos to localStorage:', err)
  }
}

// ─── Icons ───────────────────────────────────────────────────────────────────
function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  )
}

function ClipboardIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-16 h-16 text-indigo-200"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="4" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" />
      <path d="M12 11v6M9 14h6" />
    </svg>
  )
}

// ─── Components ──────────────────────────────────────────────────────────────

interface TodoItemProps {
  todo: Todo
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
  return (
    <li
      className="group flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-150 hover:bg-indigo-50"
      data-testid="todo-item"
    >
      {/* Checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.completed}
        aria-label={todo.completed ? `Mark "${todo.text}" as incomplete` : `Mark "${todo.text}" as complete`}
        onClick={() => onToggle(todo.id)}
        className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-1 ${
          todo.completed
            ? 'bg-indigo-500 border-indigo-500'
            : 'border-gray-300 hover:border-indigo-400'
        }`}
        data-testid="todo-checkbox"
      >
        {todo.completed && (
          <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {/* Text */}
      <span
        className={`flex-1 text-sm leading-relaxed transition-colors duration-150 ${
          todo.completed ? 'line-through text-gray-400' : 'text-gray-700'
        }`}
        data-testid="todo-text"
      >
        {todo.text}
      </span>

      {/* Delete button */}
      <button
        type="button"
        aria-label={`Delete "${todo.text}"`}
        onClick={() => onDelete(todo.id)}
        className="flex-shrink-0 p-1 rounded text-gray-300 hover:text-red-400 transition-colors duration-150 opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-red-300"
        data-testid="todo-delete"
      >
        <TrashIcon />
      </button>
    </li>
  )
}

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos)
  const [inputValue, setInputValue] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const inputRef = useRef<HTMLInputElement>(null)

  // Persist on every change
  useEffect(() => {
    saveTodos(todos)
  }, [todos])

  const addTodo = useCallback(() => {
    const text = inputValue.trim()
    if (!text) return
    const newTodo: Todo = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      text,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    setTodos(prev => [...prev, newTodo])
    setInputValue('')
    inputRef.current?.focus()
  }, [inputValue])

  const toggleTodo = useCallback((id: string) => {
    setTodos(prev =>
      prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t))
    )
  }, [])

  const deleteTodo = useCallback((id: string) => {
    setTodos(prev => prev.filter(t => t.id !== id))
  }, [])

  const clearCompleted = useCallback(() => {
    setTodos(prev => prev.filter(t => !t.completed))
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') addTodo()
  }

  // Derived state
  const filteredTodos = todos.filter(t => {
    if (filter === 'active') return !t.completed
    if (filter === 'completed') return t.completed
    return true
  })

  const activeCount = todos.filter(t => !t.completed).length
  const completedCount = todos.filter(t => t.completed).length
  const hasCompletedTodos = completedCount > 0

  const filterTabs: { label: string; value: Filter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ]

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-start pt-16 pb-16 px-4">
      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-500 to-violet-500 px-6 pt-8 pb-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">
            ✅ SimpleTodo
          </h1>
          <p className="text-indigo-100 text-sm mt-1">Keep your day on track</p>
        </div>

        {/* Input area */}
        <div className="px-4 py-4 border-b border-gray-100">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What needs to be done?"
              aria-label="New todo input"
              className="flex-1 px-4 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition"
              data-testid="todo-input"
            />
            <button
              type="button"
              onClick={addTodo}
              aria-label="Add todo"
              className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-1 whitespace-nowrap"
              data-testid="todo-add-button"
            >
              Add
            </button>
          </div>
        </div>

        {/* Todo list or Empty state */}
        <div className="min-h-[240px]">
          {filteredTodos.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-16 gap-4"
              data-testid="empty-state"
            >
              <ClipboardIcon />
              <p className="text-gray-400 text-sm font-medium">
                {todos.length === 0
                  ? 'No todos yet — add one above!'
                  : filter === 'active'
                  ? 'No active todos — nice work!'
                  : 'No completed todos yet.'}
              </p>
            </div>
          ) : (
            <ul className="px-2 py-2 divide-y divide-gray-50" data-testid="todo-list">
              {filteredTodos.map(todo => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  onToggle={toggleTodo}
                  onDelete={deleteTodo}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {todos.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
            {/* Filter tabs */}
            <div className="flex items-center justify-center gap-1 mb-3">
              {filterTabs.map(tab => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFilter(tab.value)}
                  aria-pressed={filter === tab.value}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    filter === tab.value
                      ? 'bg-indigo-500 text-white'
                      : 'text-gray-500 hover:bg-gray-200'
                  }`}
                  data-testid={`filter-${tab.value}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Count + Clear */}
            <div className="flex items-center justify-between">
              <span
                className="text-xs text-gray-400"
                data-testid="active-count"
              >
                {activeCount === 1 ? '1 item left' : `${activeCount} items left`}
              </span>
              {hasCompletedTodos && (
                <button
                  type="button"
                  onClick={clearCompleted}
                  className="text-xs text-gray-400 hover:text-red-400 transition-colors duration-150 focus:outline-none focus:underline"
                  data-testid="clear-completed"
                >
                  Clear Completed
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
