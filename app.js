const API_BASE = 'http://localhost:3000/api';

function getCurrentUser() {
  const stored = localStorage.getItem('currentUser');
  return stored ? JSON.parse(stored) : null;
}

function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

function clearCurrentUser() {
  localStorage.removeItem('currentUser');
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Server error');
  }

  return response.json();
}

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const logoutButtons = document.querySelectorAll('[data-action="logout"]');
const currentUser = getCurrentUser();

logoutButtons.forEach((button) => {
  button.addEventListener('click', () => {
    clearCurrentUser();
    window.location.href = 'login.html';
  });
});

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
      const result = await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setCurrentUser(result.user);
      window.location.href = 'dashboard.html';
    } catch (error) {
      alert(error.message);
    }
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
      const result = await apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      });
      setCurrentUser(result.user);
      window.location.href = 'dashboard.html';
    } catch (error) {
      alert(error.message);
    }
  });
}

if (window.location.pathname.endsWith('dashboard.html')) {
  if (!currentUser) {
    window.location.href = 'login.html';
  }

  document.getElementById('user-name').textContent = currentUser.name;

  const projectsContainer = document.getElementById('projects-container');
  const projectForm = document.getElementById('project-form');

  async function loadDashboard() {
    const data = await apiRequest('/dashboard');
    document.getElementById('projects-count').textContent = data.projects;
    document.getElementById('completed-count').textContent = data.completed;
    document.getElementById('pending-count').textContent = data.pending;
    document.getElementById('users-count').textContent = data.users;
  }

  async function loadProjects() {
    const result = await apiRequest(`/projects?userId=${currentUser.id}`);
    projectsContainer.innerHTML = '';

    if (result.projects.length === 0) {
      projectsContainer.innerHTML = '<p class="empty-state">No projects yet. Create one to get started.</p>';
      return;
    }

    result.projects.forEach((project) => {
      const card = document.createElement('div');
      card.className = 'project-card';
      card.innerHTML = `
        <h3>${project.name}</h3>
        <p>${project.description}</p>
        <span>Deadline: ${project.deadline}</span>
      `;
      projectsContainer.appendChild(card);
    });
  }

  projectForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('project-name').value;
    const description = document.getElementById('project-description').value;
    const deadline = document.getElementById('project-deadline').value;

    await apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify({ name, description, deadline, userId: currentUser.id })
    });

    projectForm.reset();
    await loadDashboard();
    await loadProjects();
  });

  loadDashboard();
  loadProjects();
}

if (window.location.pathname.endsWith('board.html')) {
  if (!currentUser) {
    window.location.href = 'login.html';
  }

  document.getElementById('user-name').textContent = currentUser.name;

  const projectSelect = document.getElementById('project-select');
  const taskForm = document.getElementById('task-form');
  const todoList = document.getElementById('todo-list');
  const inprogressList = document.getElementById('inprogress-list');
  const doneList = document.getElementById('done-list');
  const selectedTaskName = document.getElementById('selected-task-name');
  const taskComments = document.getElementById('task-comments');
  const commentForm = document.getElementById('comment-form');

  let selectedTaskId = null;

  async function loadProjects() {
    const result = await apiRequest(`/projects?userId=${currentUser.id}`);
    projectSelect.innerHTML = '<option value="">Select project</option>';
    result.projects.forEach((project) => {
      const option = document.createElement('option');
      option.value = project.id;
      option.textContent = project.name;
      projectSelect.appendChild(option);
    });
  }

  async function loadTasks(projectId) {
    if (!projectId) {
      todoList.innerHTML = '<p class="empty-state">Choose a project to view tasks.</p>';
      inprogressList.innerHTML = '';
      doneList.innerHTML = '';
      return;
    }

    const result = await apiRequest(`/tasks?projectId=${projectId}`);
    const tasks = result.tasks;

    todoList.innerHTML = '';
    inprogressList.innerHTML = '';
    doneList.innerHTML = '';

    tasks.forEach((task) => {
      const card = document.createElement('div');
      card.className = 'task-card';
      card.draggable = true;
      card.dataset.id = task.id;
      card.innerHTML = `
        <strong>${task.name}</strong>
        <p>${task.assignedTo}</p>
        <span>${task.deadline}</span>
      `;

      card.addEventListener('dragstart', (event) => {
        card.classList.add('dragging');
        event.dataTransfer.setData('text/plain', task.id);
      });

      card.addEventListener('click', () => {
        selectedTaskId = task.id;
        selectedTaskName.textContent = task.name;
        loadComments(task.id);
      });

      if (task.status === 'todo') {
        todoList.appendChild(card);
      } else if (task.status === 'inprogress') {
        inprogressList.appendChild(card);
      } else {
        doneList.appendChild(card);
      }
    });
  }

  async function loadComments(taskId) {
    const result = await apiRequest(`/comments?taskId=${taskId}`);
    taskComments.innerHTML = '';

    if (result.comments.length === 0) {
      taskComments.innerHTML = '<p class="empty-state">No comments yet.</p>';
      return;
    }

    result.comments.forEach((comment) => {
      const item = document.createElement('div');
      item.className = 'comment-item';
      item.innerHTML = `<p>${comment.message}</p><small>${new Date(comment.createdAt).toLocaleString()}</small>`;
      taskComments.appendChild(item);
    });
  }

  async function updateTaskStatus(taskId, status) {
    await apiRequest(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    loadTasks(projectSelect.value);
  }

  const lists = [todoList, inprogressList, doneList];
  lists.forEach((list) => {
    list.addEventListener('dragover', (event) => {
      event.preventDefault();
    });

    list.addEventListener('drop', async (event) => {
      event.preventDefault();
      const id = event.dataTransfer.getData('text/plain');
      const dragged = document.querySelector(`[data-id='${id}']`);
      if (dragged) {
        const status = list.id === 'todo-list' ? 'todo' : list.id === 'inprogress-list' ? 'inprogress' : 'done';
        await updateTaskStatus(id, status);
        dragged.classList.remove('dragging');
      }
    });
  });

  projectSelect.addEventListener('change', async () => {
    await loadTasks(projectSelect.value);
    selectedTaskName.textContent = 'Select a task to view comments';
    taskComments.innerHTML = '';
  });

  taskForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const projectId = Number(projectSelect.value);
    const name = document.getElementById('task-name').value;
    const assignedTo = document.getElementById('task-assigned').value;
    const deadline = document.getElementById('task-deadline').value;

    if (!projectId) {
      alert('Please select a project first.');
      return;
    }

    await apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify({ projectId, assignedTo, name, status: 'todo', deadline })
    });

    taskForm.reset();
    loadTasks(projectId);
  });

  commentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!selectedTaskId) {
      alert('Select a task before adding comments.');
      return;
    }

    const message = document.getElementById('comment-message').value;
    await apiRequest('/comments', {
      method: 'POST',
      body: JSON.stringify({ taskId: selectedTaskId, userId: currentUser.id, message })
    });

    document.getElementById('comment-message').value = '';
    loadComments(selectedTaskId);
  });

  loadProjects();
}
