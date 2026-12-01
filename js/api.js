/* ==========================================================================
   My Little Life OS — Backend REST API Client (/api/v1)
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  const BASE_URL = 'http://localhost:8080/api/v1';

  async function request(path, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    };

    const response = await fetch(`${BASE_URL}${path}`, config);
    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const errBody = await response.json();
        if (errBody && errBody.message) {
          message = errBody.message;
        }
      } catch {
        // Ignore JSON parse error on non-JSON error responses
      }
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) {
      return null;
    }
    return response.json();
  }

  LifeOS.Api = {
    BASE_URL,

    // Categories
    getCategories: () => request('/categories'),
    createCategory: (payload) =>
      request('/categories', { method: 'POST', body: JSON.stringify(payload) }),
    updateCategory: (id, payload) =>
      request(`/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    deleteCategory: (id) =>
      request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    addCategoryActivity: (id, name) =>
      request(`/categories/${encodeURIComponent(id)}/activities`, {
        method: 'POST',
        body: JSON.stringify({ name })
      }),
    removeCategoryActivity: (id, name) =>
      request(`/categories/${encodeURIComponent(id)}/activities?name=${encodeURIComponent(name)}`, {
        method: 'DELETE'
      }),

    // Tasks
    getTasks: (params = {}) => {
      const qs = new URLSearchParams();
      if (params.plannedDate) qs.set('plannedDate', params.plannedDate);
      if (params.categoryId) qs.set('categoryId', params.categoryId);
      if (params.status) qs.set('status', params.status);
      const query = qs.toString();
      return request(`/tasks${query ? `?${query}` : ''}`);
    },
    getTaskById: (id) => request(`/tasks/${encodeURIComponent(id)}`),
    createTask: (payload) =>
      request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
    updateTask: (id, payload) =>
      request(`/tasks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
    updateTaskStatus: (id, status) =>
      request(`/tasks/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      }),
    completeTask: (id) =>
      request(`/tasks/${encodeURIComponent(id)}/complete`, { method: 'PATCH' }),
    toggleSubtask: (taskId, subtaskId) =>
      request(`/tasks/${encodeURIComponent(taskId)}/subtasks/${encodeURIComponent(subtaskId)}/toggle`, {
        method: 'PATCH'
      }),
    reorderTasks: (orderedIds) =>
      request('/tasks/reorder', { method: 'PUT', body: JSON.stringify({ orderedIds }) }),
    deleteTask: (id) =>
      request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    // Brain Dump
    getBrainDump: () => request('/brain-dump'),
    createBrainDump: (payload) =>
      request('/brain-dump', { method: 'POST', body: JSON.stringify(payload) }),
    deleteBrainDump: (id) =>
      request(`/brain-dump/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    // DSA Tracker
    getDsaLogs: () => request('/dsa-logs'),
    createDsaLog: (payload) =>
      request('/dsa-logs', { method: 'POST', body: JSON.stringify(payload) }),
    deleteDsaLog: (id) =>
      request(`/dsa-logs/${encodeURIComponent(id)}`, { method: 'DELETE' })
  };
})(window.LifeOS);
