const express = require('express');
const router = express.Router();

const projects = [];
const tasks = [];
const comments = [];
const users = [];

router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  if (users.some((user) => user.email === email)) {
    return res.status(409).json({ message: 'Email already in use' });
  }

  const user = { id: users.length + 1, name, email, password };
  users.push(user);
  res.status(201).json({ user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  res.json({ user });
});

router.get('/dashboard', (req, res) => {
  const completed = tasks.filter((task) => task.status === 'done').length;
  const pending = tasks.filter((task) => task.status !== 'done').length;
  res.json({
    projects: projects.length,
    completed,
    pending,
    users: users.length
  });
});

router.get('/projects', (req, res) => {
  const userId = Number(req.query.userId);
  const result = userId ? projects.filter((project) => project.userId === userId) : projects;
  res.json({ projects: result });
});

router.get('/projects/:id', (req, res) => {
  const project = projects.find((project) => project.id === Number(req.params.id));
  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }
  res.json({ project });
});

router.post('/projects', (req, res) => {
  const { name, description, deadline, userId } = req.body;
  if (!name || !description || !deadline || !userId) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const project = {
    id: projects.length + 1,
    name,
    description,
    deadline,
    userId,
    createdAt: new Date()
  };
  projects.push(project);
  res.status(201).json({ project });
});

router.get('/tasks', (req, res) => {
  const projectId = Number(req.query.projectId);
  const result = projectId ? tasks.filter((task) => task.projectId === projectId) : tasks;
  res.json({ tasks: result });
});

router.post('/tasks', (req, res) => {
  const { projectId, assignedTo, name, status, deadline } = req.body;
  if (!projectId || !assignedTo || !name || !status || !deadline) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const task = {
    id: tasks.length + 1,
    projectId,
    assignedTo,
    name,
    status,
    deadline,
    createdAt: new Date()
  };
  tasks.push(task);
  res.status(201).json({ task });
});

router.put('/tasks/:id', (req, res) => {
  const task = tasks.find((item) => item.id === Number(req.params.id));
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }
  const { status, assignedTo, name, deadline } = req.body;
  if (status) task.status = status;
  if (assignedTo) task.assignedTo = assignedTo;
  if (name) task.name = name;
  if (deadline) task.deadline = deadline;
  res.json({ task });
});

router.get('/comments', (req, res) => {
  const taskId = Number(req.query.taskId);
  const result = taskId ? comments.filter((comment) => comment.taskId === taskId) : comments;
  res.json({ comments: result });
});

router.post('/comments', (req, res) => {
  const { taskId, userId, message } = req.body;
  if (!taskId || !userId || !message) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const comment = {
    id: comments.length + 1,
    taskId,
    userId,
    message,
    createdAt: new Date()
  };
  comments.push(comment);
  res.status(201).json({ comment });
});

router.get('/users', (req, res) => {
  res.json({ users, count: users.length });
});

module.exports = router;
