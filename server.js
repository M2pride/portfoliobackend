/**
 * =============================================
 *   PORTFOLIO BACKEND - Node.js + Express
 *   Database: MongoDB (via Mongoose)
 * =============================================
 *
 * HOW TO RUN:
 *   1. npm install
 *   2. Make sure MongoDB is running locally OR set MONGO_URI in .env
 *   3. node server.js  (or: npx nodemon server.js for auto-restart)
 *   4. API runs at http://localhost:5000
 */

const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const dotenv     = require('dotenv');

dotenv.config();                    // Load environment variables from .env
const app = express();

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors());                    // Allow requests from your frontend
app.use(express.json());            // Parse incoming JSON bodies
app.use(express.static('../frontend')); // Serve frontend files

// ── MongoDB Connection ─────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/portfolio';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅  MongoDB connected'))
  .catch(err => console.error('❌  MongoDB error:', err));

// ── Project Schema & Model ─────────────────────────────────────────────────
/**
 * A "Schema" defines what shape each document in MongoDB will have.
 * A "Model" lets you create/read/update/delete (CRUD) those documents.
 */
const projectSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, required: true },
  tech:        { type: [String], default: [] },   // Array of tech tags e.g. ["React","Node"]
  github:      { type: String, default: '' },
  live:        { type: String, default: '' },
  image:       { type: String, default: '' },     // URL to a screenshot
  featured:    { type: Boolean, default: false },
}, { timestamps: true });                         // Adds createdAt & updatedAt automatically

const Project = mongoose.model('Project', projectSchema);

// ── Contact Message Schema ─────────────────────────────────────────────────
const messageSchema = new mongoose.Schema({
  name:    { type: String, required: true },
  email:   { type: String, required: true },
  message: { type: String, required: true },
}, { timestamps: true });

const Message = mongoose.model('Message', messageSchema);

// ══════════════════════════════════════════════════════════════════════════
//   ROUTES  (each route = one API endpoint the frontend can call)
// ══════════════════════════════════════════════════════════════════════════

// ── GET /api/projects  →  return all projects ──────────────────────────────
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 }); // newest first
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// ── GET /api/projects/:id  →  return one project ──────────────────────────
app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// ── POST /api/projects  →  create a new project ───────────────────────────
app.post('/api/projects', async (req, res) => {
  try {
    const project = new Project(req.body);  // Create model instance from request body
    await project.save();                   // Save to MongoDB
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── PUT /api/projects/:id  →  update a project ────────────────────────────
app.put('/api/projects/:id', async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }    // Return updated doc & validate
    );
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── DELETE /api/projects/:id  →  delete a project ─────────────────────────
// ── DELETE /api/projects/all  →  delete ALL projects
app.delete('/api/projects/all', async (req, res) => {
  try {
    await Project.deleteMany({});
    res.json({ message: 'All projects deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete all projects' });
  }
});
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// ── POST /api/contact  →  save a contact message ──────────────────────────
app.post('/api/contact', async (req, res) => {
  try {
    const msg = new Message(req.body);
    await msg.save();
    res.status(201).json({ message: 'Message received! I will get back to you soon.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── Seed route: populate sample projects (run once) ───────────────────────
app.post('/api/seed', async (req, res) => {
  await Project.deleteMany({});
  const samples = [
    {
      title: 'E-Commerce Platform',
      description: 'A full-stack shopping app with cart, authentication, and payment integration.',
      tech: ['React', 'Node.js', 'MongoDB', 'Stripe'],
      github: 'https://github.com',
      live: 'https://example.com',
      featured: true,
    },
    {
      title: 'Weather Dashboard',
      description: 'Real-time weather app using OpenWeather API with beautiful animated UI.',
      tech: ['JavaScript', 'CSS', 'OpenWeather API'],
      github: 'https://github.com',
      live: 'https://example.com',
      featured: true,
    },
    {
      title: 'Task Manager API',
      description: 'RESTful API with JWT auth, CRUD operations and role-based access control.',
      tech: ['Express.js', 'PostgreSQL', 'JWT'],
      github: 'https://github.com',
      featured: false,
    },
    {
      title: 'ML Assignment Tracker',
      description: 'A tool to manage machine learning coursework, notes, and progress.',
      tech: ['Python', 'Flask', 'SQLite'],
      github: 'https://github.com',
      featured: false,
    },
  ];
  const created = await Project.insertMany(samples);
  res.json({ message: `Seeded ${created.length} projects` });
});

// ── Start Server ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀  Server running at http://localhost:${PORT}`);
  console.log(`📦  Seed sample data: POST http://localhost:${PORT}/api/seed`);
});
