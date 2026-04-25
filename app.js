(() => {
  const STORAGE_KEY = 'todo-app-v1';

  // --- State ---
  let todos = load();
  let filter = 'all';

  // --- DOM refs ---
  const form = document.getElementById('inputForm');
  const input = document.getElementById('todoInput');
  const list = document.getElementById('todoList');
  const emptyState = document.getElementById('emptyState');
  const emptyMessage = document.getElementById('emptyMessage');
  const countEl = document.getElementById('count');
  const clearBtn = document.getElementById('clearBtn');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const errorMessage = document.getElementById('errorMessage');

  // --- Persistence ---
  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  // --- Actions ---
  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    todos.unshift({
      id: crypto.randomUUID(),
      text: trimmed,
      completed: false,
      createdAt: Date.now(),
    });
    save();
    render();
  }

  function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed;
      save();
      render();
    }
  }

  function deleteTodo(id) {
    todos = todos.filter(t => t.id !== id);
    save();
    render();
  }

  function updateText(id, text) {
    const trimmed = text.trim();
    if (!trimmed) {
      deleteTodo(id);
      return;
    }
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.text = trimmed;
      save();
    }
  }

  function clearCompleted() {
    todos = todos.filter(t => !t.completed);
    save();
    render();
  }

  function setFilter(f) {
    filter = f;
    filterBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === f);
    });
    render();
  }

  // --- Render ---
  function getFiltered() {
    switch (filter) {
      case 'active':    return todos.filter(t => !t.completed);
      case 'completed': return todos.filter(t => t.completed);
      default:          return todos;
    }
  }

  function render() {
    const visible = getFiltered();
    const activeCount = todos.filter(t => !t.completed).length;
    const hasCompleted = todos.some(t => t.completed);

    // Count
    countEl.textContent = `${activeCount} 件未完了`;

    // Clear button
    clearBtn.style.visibility = hasCompleted ? 'visible' : 'hidden';

    // Empty state
    if (visible.length === 0) {
      list.innerHTML = '';
      emptyState.hidden = false;
      emptyMessage.textContent =
        filter === 'active'    ? '未完了のタスクはありません' :
        filter === 'completed' ? '完了済みのタスクはありません' :
                                 'タスクがありません';
    } else {
      emptyState.hidden = true;
      list.innerHTML = '';
      visible.forEach(todo => {
        list.appendChild(createItem(todo));
      });
    }
  }

  function createItem(todo) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');
    li.dataset.id = todo.id;

    // Checkbox
    const wrap = document.createElement('div');
    wrap.className = 'checkbox-wrap';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', '完了');
    checkbox.addEventListener('change', () => toggleTodo(todo.id));
    wrap.appendChild(checkbox);

    // Text (double-click to edit)
    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;
    span.title = 'ダブルクリックで編集';

    span.addEventListener('dblclick', () => startEdit(span, todo.id));

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', '削除');
    deleteBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
        <path d="M10 11v6M14 11v6"/>
        <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
      </svg>`;
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(wrap);
    li.appendChild(span);
    li.appendChild(deleteBtn);
    return li;
  }

  // --- Inline edit ---
  function startEdit(span, id) {
    span.contentEditable = 'true';
    span.focus();

    // Move cursor to end
    const range = document.createRange();
    range.selectNodeContents(span);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function commit() {
      span.contentEditable = 'false';
      updateText(id, span.textContent);
      span.removeEventListener('blur', commit);
      span.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        span.blur();
      }
      if (e.key === 'Escape') {
        const todo = todos.find(t => t.id === id);
        if (todo) span.textContent = todo.text;
        span.contentEditable = 'false';
        span.removeEventListener('blur', commit);
        span.removeEventListener('keydown', onKey);
      }
    }

    span.addEventListener('blur', commit);
    span.addEventListener('keydown', onKey);
  }

  // --- Events ---
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!input.value.trim()) {
      errorMessage.hidden = false;
      return;
    }
    errorMessage.hidden = true;
    addTodo(input.value);
    input.value = '';
  });

  input.addEventListener('input', () => {
    if (input.value.trim()) errorMessage.hidden = true;
  });

  clearBtn.addEventListener('click', clearCompleted);

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  // Keyboard shortcut: / to focus input
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
  });

  // --- Init ---
  render();
})();
