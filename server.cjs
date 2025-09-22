const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const SECRET = 'your_jwt_secret';

// --- Connect to MongoDB ---
mongoose.connect('mongodb://localhost:27017/jobportal', { useNewUrlParser: true, useUnifiedTopology: true });

// --- Schemas ---
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const jobSchema = new mongoose.Schema({
  title: String,
  company: String,
  location: String,
  logo: String,
  description: String,
  type: String,
  salary: String,
  skills: String,
  experience: String,
  deadline: Date,
  benefits: String
});
const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  name: String,
  email: String,
  message: String,
  appliedAt: { type: Date, default: Date.now }
});
// Feedback schema (if using MongoDB/Mongoose)
const feedbackSchema = new mongoose.Schema({
  user: String,
  email: String,
  message: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Job = mongoose.model('Job', jobSchema);
const Application = mongoose.model('Application', applicationSchema);
const Feedback = mongoose.model('Feedback', feedbackSchema);

// --- Auth middleware ---
function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token' });
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
function admin(req, res, next) {
  if (!req.user || !req.user.isAdmin) return res.status(403).json({ error: 'Admin only' });
  next();
}

// --- Register ---
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) return res.status(400).json({ error: 'All fields required' });
  if (await User.findOne({ $or: [{ username }, { email }] })) return res.status(400).json({ error: 'User exists' });
  const hash = await bcrypt.hash(password, 10);
  const user = new User({ username, email, password: hash });
  await user.save();
  res.json({ success: true });
});

// --- Login ---
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ _id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin }, SECRET, { expiresIn: '2h' });
  res.json({ token, isAdmin: user.isAdmin });
});

// --- Profile ---
app.get('/api/profile', auth, async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ username: user.username, email: user.email, isAdmin: user.isAdmin });
});
app.put('/api/profile', auth, async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.username = req.body.username || user.username;
  user.email = req.body.email || user.email;
  if (req.body.password) user.password = await bcrypt.hash(req.body.password, 10);
  await user.save();
  res.json({ success: true });
});

// --- Jobs ---
app.get('/api/jobs', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;
  const total = await Job.countDocuments();
  const jobs = await Job.find().skip(skip).limit(limit);
  res.json({ jobs, page, limit, total });
});
app.get('/api/jobs/:id', async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});
app.post('/api/jobs', auth, admin, async (req, res) => {
  const job = new Job(req.body);
  await job.save();
  res.json(job);
});
app.put('/api/jobs/:id', auth, admin, async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});
app.delete('/api/jobs/:id', auth, admin, async (req, res) => {
  await Job.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// --- Applications ---
app.post('/api/jobs/:id/apply', async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const { name, email, message } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email required' });
  const app = new Application({ job: job._id, jobTitle: job.title, company: job.company, name, email, message });
  await app.save();
  res.json({ success: true });
});
app.get('/api/jobs/:id/applications', auth, admin, async (req, res) => {
  const apps = await Application.find({ jobId: req.params.id });
  res.json(apps);
});
app.get('/api/applications', auth, admin, async (req, res) => {
  const apps = await Application.find();
  res.json(apps);
});
app.put('/api/applications/:id', auth, admin, async (req, res) => {
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ error: 'Application not found' });
  app.status = req.body.status || app.status;
  await app.save();
  res.json(app);
});

// --- User endpoints (admin only) ---
app.get('/api/users', auth, admin, async (req, res) => {
  const users = await User.find();
  res.json(users.map(u => ({ _id: u._id, username: u.username, email: u.email, isAdmin: u.isAdmin })));
});
app.put('/api/users/:id/ban', auth, admin, async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});
app.put('/api/users/:id/promote', auth, admin, async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.isAdmin = true;
  await user.save();
  res.json({ success: true });
});

// --- Analytics endpoints ---
app.get('/api/jobs/count', auth, admin, async (req, res) => {
  const count = await Job.countDocuments();
  res.json({ count });
});
app.get('/api/users/count', auth, admin, async (req, res) => {
  const count = await User.countDocuments();
  res.json({ count });
});
app.get('/api/applications/count', auth, admin, async (req, res) => {
  const count = await Application.countDocuments();
  res.json({ count });
});

// --- Applications for logged-in user ---
app.get('/api/applications/me', auth, async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const apps = await Application.find({ email: user.email });
  res.json(apps);
});

// --- Feedback endpoint ---
app.post('/api/feedback', async (req, res) => {
  const { user, email, message } = req.body;
  if (!user || !email || !message) return res.status(400).json({ error: 'All fields required' });
  // Save feedback to DB (see previous answers for schema)
  res.json({ success: true });
});

// --- Start server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API running on port ${PORT}`));

document.getElementById('login-form').onsubmit = async function(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const msg = document.getElementById('login-message');
  msg.textContent = '';
  if (!email || !password) {
    msg.textContent = 'Email and password required.';
    msg.style.color = 'red';
    return;
  }
  // ...rest of your login code...
};