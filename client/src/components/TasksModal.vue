<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen" class="modal-overlay" @click="close">
        <div class="modal-container tasks-modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ t('tasks.title') }}</h3>
            <button class="close-button" @click="close">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <!-- Add Task Form -->
            <div class="task-form">
              <div class="form-row">
                <div class="form-group flex-1">
                  <label for="task-title">{{ t('tasks.taskTitle') }}</label>
                  <input
                    id="task-title"
                    v-model="newTask.title"
                    type="text"
                    :placeholder="t('tasks.taskTitlePlaceholder')"
                    class="task-input"
                    @keyup.enter="handleAddTask"
                  />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="task-priority">{{ t('tasks.priority') }}</label>
                  <select
                    id="task-priority"
                    v-model="newTask.priority"
                    class="task-select"
                  >
                    <option value="high">{{ t('priority.high') }}</option>
                    <option value="medium">{{ t('priority.medium') }}</option>
                    <option value="low">{{ t('priority.low') }}</option>
                  </select>
                </div>

                <div class="form-group">
                  <label for="task-due-date">{{ t('tasks.dueDate') }}</label>
                  <input
                    id="task-due-date"
                    v-model="newTask.dueDate"
                    type="date"
                    class="task-input"
                  />
                </div>

                <div class="form-group-btn">
                  <button @click="handleAddTask" class="task-add-btn" :disabled="saving || !newTask.title.trim() || !newTask.dueDate">
                    {{ t('tasks.addTask') }}
                  </button>
                </div>
              </div>
            </div>

            <div v-if="actionError" class="task-error" role="alert">{{ actionError }}</div>

            <div class="tasks-divider"></div>

            <!-- Tasks List -->
            <div v-if="tasks.length === 0" class="no-tasks">
              {{ t('tasks.noTasks') }}
            </div>

            <div v-else class="tasks-list">
              <div
                v-for="task in tasks"
                :key="task.id"
                class="task-item"
                :class="[`priority-${task.priority}`, { completed: task.status === 'completed' }]"
              >
                <div class="task-header">
                  <div class="task-check-title">
                    <input
                      type="checkbox"
                      :checked="task.status === 'completed'"
                      @change="handleToggle(task.id, $event)"
                      class="task-checkbox"
                    />
                    <span class="task-title" @click="handleToggle(task.id)">{{ task.title }}</span>
                  </div>
                  <button @click="handleDelete(task.id)" class="task-delete-btn" :title="t('tasks.deleteTask')">
                    ×
                  </button>
                </div>

                <div class="task-footer">
                  <span class="priority-badge" :class="task.priority">
                    {{ translatePriority(task.priority) }}
                  </span>
                  <div class="task-due-date">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <rect x="2" y="3" width="10" height="9" rx="1" stroke="currentColor" stroke-width="1.2"/>
                      <path d="M4.5 1.5V4.5M9.5 1.5V4.5M2 6H12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
                    </svg>
                    {{ formatDueDate(task.dueDate) }}
                  </div>
                  <span class="status-badge" :class="getStatusClass(task.dueDate, task.status)">
                    {{ getStatusText(task.dueDate, task.status) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" @click="close">{{ t('profileDetails.close') }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script>
import { ref, watch } from 'vue'
import { useI18n } from '../composables/useI18n'
import { useTasks } from '../composables/useTasks'
import { parseLocalDate } from '../utils/date'

export default {
  name: 'TasksModal',
  props: {
    isOpen: {
      type: Boolean,
      required: true
    }
  },
  emits: ['close'],
  setup(props, { emit }) {
    const { t, currentLocale } = useI18n()
    const { tasks, addTask, deleteTask, toggleTask } = useTasks()
    const emptyTask = () => ({ title: '', priority: 'medium', dueDate: '' })
    const newTask = ref(emptyTask())
    const saving = ref(false)
    const actionError = ref(null)

    watch(() => props.isOpen, () => {
      actionError.value = null
    })

    const close = () => {
      emit('close')
    }

    // Returns true on success; otherwise shows the translated error
    const run = async (action, errorKey) => {
      actionError.value = null
      try {
        await action()
        return true
      } catch (err) {
        console.error(err)
        actionError.value = t(errorKey)
        return false
      }
    }

    const handleAddTask = async () => {
      const title = newTask.value.title.trim()
      if (saving.value || !title || !newTask.value.dueDate) return
      saving.value = true
      const saved = await run(() => addTask({
        title,
        priority: newTask.value.priority,
        dueDate: newTask.value.dueDate
      }), 'tasks.saveFailed')
      // Keep what the user typed if the save failed
      if (saved) newTask.value = emptyTask()
      saving.value = false
    }

    const handleToggle = async (taskId, event) => {
      const ok = await run(() => toggleTask(taskId), 'tasks.updateFailed')
      // Put the checkbox back if the server rejected the change
      if (!ok && event) event.target.checked = !event.target.checked
    }

    const handleDelete = (taskId) => run(() => deleteTask(taskId), 'tasks.deleteFailed')

    const daysUntil = (dateString) => {
      const due = parseLocalDate(dateString)
      if (!due) return null
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      due.setHours(0, 0, 0, 0)
      // round, not ceil: a daylight saving change makes a day 23 or 25 hours
      return Math.round((due - today) / (1000 * 60 * 60 * 24))
    }

    const formatDueDate = (dateString) => {
      const diffDays = daysUntil(dateString)
      if (diffDays === null) return '-'
      const date = parseLocalDate(dateString)
      const today = new Date()

      const isJapanese = currentLocale.value === 'ja'

      if (diffDays === 0) return isJapanese ? '今日' : 'today'
      if (diffDays === 1) return isJapanese ? '明日' : 'tomorrow'
      if (diffDays === -1) return isJapanese ? '昨日' : 'yesterday'
      if (diffDays < 0) return isJapanese ? `${Math.abs(diffDays)}日前` : `${Math.abs(diffDays)} days ago`
      if (diffDays < 7) return isJapanese ? `${diffDays}日後` : `in ${diffDays} days`

      const locale = isJapanese ? 'ja-JP' : 'en-US'
      return date.toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
      })
    }

    const getStatusClass = (dueDate, status) => {
      if (status === 'completed') return 'completed'

      const diffDays = daysUntil(dueDate)
      if (diffDays === null) return 'upcoming'

      if (diffDays < 0) return 'overdue'
      if (diffDays <= 1) return 'urgent'
      return 'upcoming'
    }

    const getStatusText = (dueDate, status) => {
      const isJapanese = currentLocale.value === 'ja'

      if (status === 'completed') return isJapanese ? '完了' : 'Completed'

      const statusClass = getStatusClass(dueDate, status)
      if (statusClass === 'overdue') return isJapanese ? '期限超過' : 'Overdue'
      if (statusClass === 'urgent') return isJapanese ? 'もうすぐ期限' : 'Due Soon'
      return isJapanese ? '予定' : 'Upcoming'
    }

    const translatePriority = (priority) => {
      const priorityMap = {
        'high': t('priority.high'),
        'medium': t('priority.medium'),
        'low': t('priority.low')
      }
      return priorityMap[priority] || priority
    }

    return {
      t,
      newTask,
      tasks,
      saving,
      actionError,
      close,
      handleAddTask,
      handleToggle,
      handleDelete,
      formatDueDate,
      getStatusClass,
      getStatusText,
      translatePriority
    }
  }
}
</script>

<style scoped>
.tasks-modal-container {
  max-width: 900px;
}

.task-form {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  margin-bottom: var(--space-4);
}

.form-row {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.form-row:last-child {
  margin-bottom: 0;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}

.form-group.flex-1 {
  flex: 1;
}

.form-group-btn {
  display: flex;
  align-items: flex-end;
}

label {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.task-select {
  cursor: pointer;
  appearance: none;
  padding-right: 2.5rem;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M4 6l4 4 4-4' stroke='%2364748b' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
}

.task-error {
  margin-bottom: 0;
  padding: 0.75rem 1rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #991b1b;
  font-size: 0.875rem;
}

.task-add-btn {
  min-height: var(--control-height);
  padding: 0 var(--space-4);
  background: var(--color-accent);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.task-add-btn:hover:not(:disabled) {
  background: var(--color-accent-hover);
}

.task-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.tasks-divider {
  height: 1px;
  background: var(--color-border);
  margin: var(--space-4) 0;
}

.no-tasks {
  text-align: center;
  padding: var(--space-6);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.task-item {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
}

.task-item.completed {
  opacity: 0.6;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
  gap: 1rem;
}

.task-check-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}

.task-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
  flex-shrink: 0;
}

.task-title {
  flex: 1;
  cursor: pointer;
  user-select: none;
  font-size: var(--text-sm);
  font-weight: 600;
}

.task-item.completed .task-title {
  text-decoration: line-through;
  color: var(--color-faint);
}

.task-delete-btn {
  width: 28px;
  height: 28px;
  background: none;
  color: var(--color-muted);
  border: none;
  border-radius: var(--radius-sm);
  font-size: var(--text-lg);
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.task-delete-btn:hover {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.task-footer {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.priority-badge,
.status-badge {
  font-size: var(--text-xs);
  font-weight: 600;
  padding: 0.125rem var(--space-2);
  border-radius: var(--radius-sm);
}

.priority-badge.high,
.status-badge.overdue {
  background: var(--color-danger-soft);
  color: var(--color-danger-text);
}

.priority-badge.medium,
.status-badge.urgent {
  background: var(--color-warning-soft);
  color: var(--color-warning-text);
}

.priority-badge.low,
.status-badge.upcoming {
  background: var(--color-info-soft);
  color: var(--color-info-text);
}

.task-due-date {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.813rem;
  color: var(--color-muted);
}

.task-due-date svg {
  color: var(--color-faint);
}

.status-badge {
  margin-left: auto;
}

.status-badge.completed {
  background: var(--color-success-soft);
  color: var(--color-success-text);
}
</style>
