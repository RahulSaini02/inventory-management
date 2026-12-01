import { ref, computed } from 'vue'
import { api } from '../api'
import { useAuth } from './useAuth'

// Shared state so the tasks modal and the profile badge stay in sync
const apiTasks = ref([])

export function useTasks() {
  const { currentUser, toggleBuiltInTask, removeBuiltInTask } = useAuth()

  const tasks = computed(() => [...apiTasks.value, ...currentUser.value.tasks])
  const pendingTaskCount = computed(() => tasks.value.filter(task => task.status === 'pending').length)

  const isBuiltIn = (taskId) => currentUser.value.tasks.some(task => task.id === taskId)

  const loadTasks = async () => {
    try {
      apiTasks.value = await api.getTasks()
    } catch (err) {
      console.error('Failed to load tasks:', err)
    }
  }

  // The mutations below throw on failure so the caller can show an error
  const addTask = async (taskData) => {
    const newTask = await api.createTask(taskData)
    apiTasks.value = [newTask, ...apiTasks.value]
  }

  const deleteTask = async (taskId) => {
    if (isBuiltIn(taskId)) {
      removeBuiltInTask(taskId)
      return
    }
    await api.deleteTask(taskId)
    apiTasks.value = apiTasks.value.filter(task => task.id !== taskId)
  }

  const toggleTask = async (taskId) => {
    if (isBuiltIn(taskId)) {
      toggleBuiltInTask(taskId)
      return
    }
    const updated = await api.toggleTask(taskId)
    apiTasks.value = apiTasks.value.map(task => task.id === taskId ? updated : task)
  }

  return { tasks, pendingTaskCount, loadTasks, addTask, deleteTask, toggleTask }
}
