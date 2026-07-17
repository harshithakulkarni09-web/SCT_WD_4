/* ==========================================================
   TASKS APP — main script
   All data is persisted to localStorage under the key 'tasks_app_v1'.
   ========================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'tasks_app_v1';
  const THEME_KEY = 'tasks_app_theme';
  const USER_NAME = 'Harshitha';

  /* ---------- state ---------- */
  let tasks = loadTasks();
  let editingId = null;      // id currently being edited, null = adding new
  let deleteTargetId = null; // id pending delete confirmation
  let currentFilter = 'all'; // all | pending | completed
  let categoryFilter = 'all';
  let priorityFilter = 'all';
  let sortMode = 'newest';
  let searchQuery = '';
  let completedCollapsed = false;

  /* ---------- element refs ---------- */
  const el = {
    searchInput: document.getElementById('searchInput'),
    themeToggle: document.getElementById('themeToggle'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    greetingText: document.getElementById('greetingText'),
    dateText: document.getElementById('dateText'),
    timeText: document.getElementById('timeText'),
    statTotal: document.getElementById('statTotal'),
    statPending: document.getElementById('statPending'),
    statCompleted: document.getElementById('statCompleted'),
    statPct: document.getElementById('statPct'),
    progressRing: document.getElementById('progressRing'),
    filterChips: document.getElementById('filterChips'),
    categoryFilter: document.getElementById('categoryFilter'),
    priorityFilter: document.getElementById('priorityFilter'),
    sortSelect: document.getElementById('sortSelect'),
    pendingList: document.getElementById('pendingList'),
    completedWrap: document.getElementById('completedWrap'),
    completedList: document.getElementById('completedList'),
    completedToggle: document.getElementById('completedToggle'),
    completedChevron: document.getElementById('completedChevron'),
    completedCount: document.getElementById('completedCount'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptySubtitle: document.getElementById('emptySubtitle'),
    fabAdd: document.getElementById('fabAdd'),
    scrollTopBtn: document.getElementById('scrollTopBtn'),
    modalOverlay: document.getElementById('taskModalOverlay'),
    modalTitle: document.getElementById('modalTitle'),
    closeModal: document.getElementById('closeModal'),
    taskForm: document.getElementById('taskForm'),
    taskTitle: document.getElementById('taskTitle'),
    titleField: document.getElementById('taskTitle').closest('.field'),
    taskDesc: document.getElementById('taskDesc'),
    taskCategory: document.getElementById('taskCategory'),
    taskPriority: document.getElementById('taskPriority'),
    taskDate: document.getElementById('taskDate'),
    taskTime: document.getElementById('taskTime'),
    taskNotes: document.getElementById('taskNotes'),
    cancelBtn: document.getElementById('cancelBtn'),
    confirmOverlay: document.getElementById('confirmOverlay'),
    confirmCancel: document.getElementById('confirmCancel'),
    confirmDelete: document.getElementById('confirmDelete'),
    toast: document.getElementById('toast'),
  };

  const CATEGORY_COLORS = {
    Study: '#7C5CFF', Work: '#00BCD4', Personal: '#FF5D8F',
    Shopping: '#FF9A56', Health: '#17C3A2', Others: '#8B93A7'
  };

  const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

  /* ==========================================================
     PERSISTENCE
     ========================================================== */
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to load tasks', e);
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error('Failed to save tasks', e);
      showToast('Storage error — changes may not persist');
    }
  }

  /* ==========================================================
     THEME
     ========================================================== */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    el.themeIconSun.style.display = theme === 'dark' ? 'none' : 'block';
    el.themeIconMoon.style.display = theme === 'dark' ? 'block' : 'none';
  }

  el.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  /* ==========================================================
     GREETING + CLOCK
     ========================================================== */
  function updateGreetingAndClock() {
    const now = new Date();
    const hour = now.getHours();
    let greet = 'Good Evening';
    if (hour < 12) greet = 'Good Morning';
    else if (hour < 17) greet = 'Good Afternoon';
    el.greetingText.textContent = `${greet}, ${USER_NAME}`;

    el.dateText.textContent = now.toLocaleDateString(undefined, {
      weekday: 'long', month: 'long', day: 'numeric'
    });
    el.timeText.textContent = now.toLocaleTimeString(undefined, {
      hour: '2-digit', minute: '2-digit'
    });
  }

  /* ==========================================================
     UTILITIES
     ========================================================== */
  function uid() {
    return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  function formatDue(dateStr, timeStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T' + (timeStr || '00:00'));
    const dateLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const timeLabel = timeStr
      ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      : '';
    return timeLabel ? `${dateLabel}, ${timeLabel}` : dateLabel;
  }

  function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;
    const due = new Date(task.dueDate + 'T' + (task.dueTime || '23:59'));
    return due.getTime() < Date.now();
  }

  /* ==========================================================
     RENDER
     ========================================================== */
  function getFilteredSortedTasks() {
    let list = tasks.slice();

    // search
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.notes || '').toLowerCase().includes(q)
      );
    }

    // status filter
    if (currentFilter === 'pending') list = list.filter(t => !t.completed);
    if (currentFilter === 'completed') list = list.filter(t => t.completed);

    // category / priority filters
    if (categoryFilter !== 'all') list = list.filter(t => t.category === categoryFilter);
    if (priorityFilter !== 'all') list = list.filter(t => t.priority === priorityFilter);

    // sort
    list.sort((a, b) => {
      switch (sortMode) {
        case 'oldest': return a.createdAt - b.createdAt;
        case 'dueDate': {
          const ad = a.dueDate ? new Date(a.dueDate + 'T' + (a.dueTime || '00:00')).getTime() : Infinity;
          const bd = b.dueDate ? new Date(b.dueDate + 'T' + (b.dueTime || '00:00')).getTime() : Infinity;
          return ad - bd;
        }
        case 'priority':
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        case 'alpha':
          return a.title.localeCompare(b.title);
        case 'newest':
        default:
          return b.createdAt - a.createdAt;
      }
    });

    return list;
  }

  function render() {
    const filtered = getFilteredSortedTasks();
    const pending = filtered.filter(t => !t.completed);
    const completed = filtered.filter(t => t.completed);

    el.pendingList.innerHTML = pending.map(taskCardHtml).join('');
    el.completedList.innerHTML = completed.map(taskCardHtml).join('');

    el.completedWrap.style.display = completed.length ? 'block' : 'none';
    el.completedCount.textContent = completed.length;

    const totalVisible = pending.length + completed.length;
    el.emptyState.style.display = totalVisible === 0 ? 'block' : 'none';

    if (totalVisible === 0) {
      if (searchQuery.trim() || categoryFilter !== 'all' || priorityFilter !== 'all' || currentFilter !== 'all') {
        el.emptyTitle.textContent = 'No matching tasks';
        el.emptySubtitle.textContent = 'Try adjusting your search or filters.';
      } else {
        el.emptyTitle.textContent = 'All clear for now';
        el.emptySubtitle.textContent = 'Add a task below to get your day moving.';
      }
    }

    updateStats();
    attachCardListeners();
  }

  function taskCardHtml(t) {
    const overdue = isOverdue(t);
    const dueLabel = formatDue(t.dueDate, t.dueTime);
    const priorityClass = `badge-priority-${t.priority.toLowerCase()}`;
    const catColor = CATEGORY_COLORS[t.category] || '#6B7280';

    return `
      <div class="task-card ${t.completed ? 'completed' : ''}" data-id="${t.id}">
        <button class="checkbox-btn ${t.completed ? 'checked' : ''}" data-action="toggle" aria-label="Mark complete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M5 12.5L10 17.5L19 6.5" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="task-body">
          <div class="task-title-row">
            <span class="priority-dot" style="background:${priorityColor(t.priority)}"></span>
            <p class="task-title">${escapeHtml(t.title)}</p>
          </div>
          ${t.description ? `<p class="task-desc">${escapeHtml(t.description)}</p>` : ''}
          <div class="badge-row">
            <span class="badge badge-category" style="background:${hexToRgba(catColor, 0.12)};color:${catColor}">${escapeHtml(t.category)}</span>
            <span class="badge ${priorityClass}">${escapeHtml(t.priority)}</span>
            ${dueLabel ? `<span class="badge badge-due ${overdue ? 'overdue' : ''}">📅 ${dueLabel}</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          <button class="edit-btn" data-action="edit" aria-label="Edit task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 20L4.9 16.6L16.6 4.9C17.2 4.3 18.2 4.3 18.8 4.9L19.1 5.2C19.7 5.8 19.7 6.8 19.1 7.4L7.4 19.1L4 20Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
          </button>
          <button class="delete-btn" data-action="delete" aria-label="Delete task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 7H19M9 7V5C9 4.4 9.4 4 10 4H14C14.6 4 15 4.4 15 5V7M17 7L16.3 18.5C16.2 19.4 15.5 20 14.6 20H9.4C8.5 20 7.8 19.4 7.7 18.5L7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>`;
  }

  function priorityColor(p) {
    if (p === 'High') return 'var(--priority-high)';
    if (p === 'Low') return 'var(--priority-low)';
    return 'var(--priority-medium)';
  }

  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function attachCardListeners() {
    document.querySelectorAll('.task-card').forEach(card => {
      const id = card.getAttribute('data-id');
      card.querySelector('[data-action="toggle"]').addEventListener('click', () => toggleComplete(id));
      card.querySelector('[data-action="edit"]').addEventListener('click', () => openEditModal(id));
      card.querySelector('[data-action="delete"]').addEventListener('click', () => openDeleteConfirm(id));
    });
  }

  /* ==========================================================
     STATS
     ========================================================== */
  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const pct = total ? Math.round((completed / total) * 100) : 0;

    el.statTotal.textContent = total;
    el.statPending.textContent = pending;
    el.statCompleted.textContent = completed;
    el.statPct.textContent = pct + '%';

    const circumference = 2 * Math.PI * 19;
    const offset = circumference - (pct / 100) * circumference;
    el.progressRing.style.strokeDasharray = circumference.toFixed(1);
    el.progressRing.style.strokeDashoffset = offset.toFixed(1);
  }

  /* ==========================================================
     CRUD ACTIONS
     ========================================================== */
  function toggleComplete(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    t.completedAt = t.completed ? Date.now() : null;
    saveTasks();
    render();
    showToast(t.completed ? 'Task completed' : 'Marked as pending');
  }

  function openDeleteConfirm(id) {
    deleteTargetId = id;
    el.confirmOverlay.style.display = 'flex';
  }

  function closeDeleteConfirm() {
    deleteTargetId = null;
    el.confirmOverlay.style.display = 'none';
  }

  function performDelete() {
    if (!deleteTargetId) return;
    const card = document.querySelector(`.task-card[data-id="${deleteTargetId}"]`);
    const idToRemove = deleteTargetId;
    closeDeleteConfirm();

    if (card) {
      card.classList.add('removing');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== idToRemove);
        saveTasks();
        render();
        showToast('Task deleted');
      }, 260);
    } else {
      tasks = tasks.filter(t => t.id !== idToRemove);
      saveTasks();
      render();
      showToast('Task deleted');
    }
  }

  /* ==========================================================
     MODAL (ADD / EDIT)
     ========================================================== */
  function openAddModal() {
    editingId = null;
    el.modalTitle.textContent = 'New Task';
    el.taskForm.reset();
    el.titleField.classList.remove('invalid');
    el.taskPriority.value = 'Medium';
    el.modalOverlay.style.display = 'flex';
    setTimeout(() => el.taskTitle.focus(), 80);
  }

  function openEditModal(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    editingId = id;
    el.modalTitle.textContent = 'Edit Task';
    el.titleField.classList.remove('invalid');
    el.taskTitle.value = t.title;
    el.taskDesc.value = t.description || '';
    el.taskCategory.value = t.category;
    el.taskPriority.value = t.priority;
    el.taskDate.value = t.dueDate || '';
    el.taskTime.value = t.dueTime || '';
    el.taskNotes.value = t.notes || '';
    el.modalOverlay.style.display = 'flex';
    setTimeout(() => el.taskTitle.focus(), 80);
  }

  function closeModal() {
    el.modalOverlay.style.display = 'none';
    editingId = null;
  }

  function submitTaskForm(e) {
    e.preventDefault();
    const title = el.taskTitle.value.trim();

    if (!title) {
      el.titleField.classList.add('invalid');
      el.taskTitle.focus();
      return;
    }
    el.titleField.classList.remove('invalid');

    const data = {
      title,
      description: el.taskDesc.value.trim(),
      category: el.taskCategory.value,
      priority: el.taskPriority.value,
      dueDate: el.taskDate.value,
      dueTime: el.taskTime.value,
      notes: el.taskNotes.value.trim(),
    };

    if (editingId) {
      const t = tasks.find(x => x.id === editingId);
      if (t) Object.assign(t, data);
      showToast('Task updated');
    } else {
      tasks.unshift({
        id: uid(),
        ...data,
        completed: false,
        createdAt: Date.now(),
        completedAt: null,
      });
      showToast('Task added');
    }

    saveTasks();
    closeModal();
    render();
  }

  /* ==========================================================
     EVENT WIRING
     ========================================================== */
  el.fabAdd.addEventListener('click', openAddModal);
  el.closeModal.addEventListener('click', closeModal);
  el.cancelBtn.addEventListener('click', closeModal);
  el.modalOverlay.addEventListener('click', (e) => { if (e.target === el.modalOverlay) closeModal(); });
  el.taskForm.addEventListener('submit', submitTaskForm);

  el.confirmCancel.addEventListener('click', closeDeleteConfirm);
  el.confirmDelete.addEventListener('click', performDelete);
  el.confirmOverlay.addEventListener('click', (e) => { if (e.target === el.confirmOverlay) closeDeleteConfirm(); });

  el.searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });

  el.filterChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.getAttribute('data-filter');
    render();
  });

  el.categoryFilter.addEventListener('change', (e) => { categoryFilter = e.target.value; render(); });
  el.priorityFilter.addEventListener('change', (e) => { priorityFilter = e.target.value; render(); });
  el.sortSelect.addEventListener('change', (e) => { sortMode = e.target.value; render(); });

  el.completedToggle.addEventListener('click', () => {
    completedCollapsed = !completedCollapsed;
    el.completedList.style.display = completedCollapsed ? 'none' : 'flex';
    el.completedToggle.classList.toggle('collapsed', completedCollapsed);
  });

  window.addEventListener('scroll', () => {
    el.scrollTopBtn.classList.toggle('visible', window.scrollY > 300);
  });
  el.scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (el.modalOverlay.style.display === 'flex') closeModal();
      if (el.confirmOverlay.style.display === 'flex') closeDeleteConfirm();
      return;
    }
    if (typing) return;

    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openAddModal();
    }
    if (e.key === '/') {
      e.preventDefault();
      el.searchInput.focus();
    }
  });

  /* ==========================================================
     INIT
     ========================================================== */
  function init() {
    initTheme();
    updateGreetingAndClock();
    setInterval(updateGreetingAndClock, 30000);
    render();
  }

  init();
})();
