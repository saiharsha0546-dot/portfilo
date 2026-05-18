import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/portfolio';

// Local storage paths
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const PORTFOLIO_JSON_PATH = path.join(DATA_DIR, 'portfolio.json');
const FILES_JSON_PATH = path.join(DATA_DIR, 'files.json');

// Mongoose Schemas & Models
const PortfolioSchema = new mongoose.Schema({
  name: { type: String, default: 'N.HARSHA VARDHAN' },
  tagline: { type: String, default: 'Full Stack Developer & Cinematic Designer' },
  avatarUrl: { type: String, default: '' },
  bio: { type: String, default: 'Creative developer building high-end interactive digital universes. Specializing in full-stack applications, advanced web animations, and premium visual design.' },
  aboutText: { type: String, default: 'I am a highly passionate creative programmer with experience in building production-ready architectures, highly performant UI/UX systems, and robust backends. Focused on bringing together tech and art.' },
  skills: [String],
  skillsByCategory: {
    frontend: { type: [String], default: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'GSAP', 'HTML5/CSS3'] },
    backend: { type: [String], default: ['Node.js', 'Express', 'Python', 'Go'] },
    databases: { type: [String], default: ['MongoDB', 'PostgreSQL', 'Redis'] },
    tools: { type: [String], default: ['Docker', 'Git & GitHub', 'AWS', 'Vercel'] }
  },
  projects: [{
    title: { type: String, required: true },
    description: String,
    link: String,
    github: String,
    category: { type: String, default: 'Web Applications' },
    tags: [String],
    imageUrl: String
  }],
  socialLinks: {
    instagram: { type: String, default: '' },
    github: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    email: { type: String, default: '' }
  },
  certificates: [{
    title: { type: String, required: true },
    url: String,
    issuer: { type: String, default: '' },
    date: { type: String, default: '' }
  }],
  timeline: [{
    year: { type: String, required: true },
    role: { type: String, required: true },
    company: { type: String, required: true },
    description: String
  }],
  resumeUrl: { type: String, default: '' }
}, { timestamps: true });

const Portfolio = mongoose.model('Portfolio', PortfolioSchema);

const FileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true },
  size: { type: Number, required: true },
  data: { type: String, required: true }, // base64 encoded data
  category: { type: String, default: 'other' }
}, { timestamps: true });

const FileModel = mongoose.model('UploadedFile', FileSchema);

// Hybrid Database Switch State
let isMongoConnected = false;

// Seed data helper
const getSeedData = () => ({
  name: 'N.HARSHA VARDHAN',
  tagline: 'Full Stack Developer & Cinematic Designer',
  avatarUrl: '',
  bio: 'Creative developer building high-end interactive digital universes. Specializing in full-stack applications, advanced web animations, and premium visual design.',
  aboutText: 'I am a highly passionate creative programmer with experience in building production-ready architectures, highly performant UI/UX systems, and robust backends. Focused on bringing together tech and art.',
  skills: [],
  skillsByCategory: {
    frontend: [],
    backend: [],
    databases: [],
    tools: []
  },
  projects: [],
  socialLinks: {
    instagram: '',
    github: '',
    linkedin: '',
    email: ''
  },
  certificates: [],
  timeline: [],
  resumeUrl: ''
});

// Flat-file Database Helpers
const readLocalPortfolio = () => {
  try {
    if (!fs.existsSync(PORTFOLIO_JSON_PATH)) {
      const seed = getSeedData();
      fs.writeFileSync(PORTFOLIO_JSON_PATH, JSON.stringify(seed, null, 2));
      return seed;
    }
    return JSON.parse(fs.readFileSync(PORTFOLIO_JSON_PATH, 'utf-8'));
  } catch (error) {
    console.error('Error reading local portfolio:', error);
    return getSeedData();
  }
};

const writeLocalPortfolio = (data: any) => {
  try {
    fs.writeFileSync(PORTFOLIO_JSON_PATH, JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error('Error writing local portfolio:', error);
    return null;
  }
};

const readLocalFiles = () => {
  try {
    if (!fs.existsSync(FILES_JSON_PATH)) {
      fs.writeFileSync(FILES_JSON_PATH, JSON.stringify([], null, 2));
      return [];
    }
    return JSON.parse(fs.readFileSync(FILES_JSON_PATH, 'utf-8'));
  } catch (error) {
    console.error('Error reading local files:', error);
    return [];
  }
};

const writeLocalFiles = (files: any[]) => {
  try {
    fs.writeFileSync(FILES_JSON_PATH, JSON.stringify(files, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing local files database:', error);
    return false;
  }
};

// Connect to MongoDB with timeout
mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 })
  .then(() => {
    console.log('Connected to MongoDB successfully! Using MongoDB Storage.');
    isMongoConnected = true;
  })
  .catch((err) => {
    console.warn('MongoDB connection failed. Auto-switching to Flat-File Local Database.');
    isMongoConnected = false;
  });

// API Routes

// Admin Authentication
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
  
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true, token: 'session_active_token_cinematic_portfolio_harsha' });
  } else {
    res.status(401).json({ error: 'Access Denied: Invalid credentials' });
  }
});

// Fetch full portfolio settings
app.get('/api/portfolio', async (req, res) => {
  try {
    if (isMongoConnected) {
      let data = await Portfolio.findOne();
      if (!data) {
        data = await Portfolio.create(getSeedData());
      }
      res.json(data);
    } else {
      const data = readLocalPortfolio();
      res.json(data);
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching portfolio data' });
  }
});

// Update portfolio settings
app.put('/api/portfolio', async (req, res) => {
  try {
    if (isMongoConnected) {
      const updatedData = await Portfolio.findOneAndUpdate({}, req.body, { new: true, upsert: true });
      res.json(updatedData);
    } else {
      const updated = writeLocalPortfolio(req.body);
      res.json(updated);
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error updating portfolio data' });
  }
});

// Files Endpoints (Notion-like cloud drive)
// Get all files (list-only, exclude heavy base64 data for speed)
app.get('/api/files', async (req, res) => {
  try {
    if (isMongoConnected) {
      const files = await FileModel.find().select('-data').sort({ createdAt: -1 });
      res.json(files);
    } else {
      const files = readLocalFiles();
      // Exclude data payload
      const listOnly = files.map((f: any) => ({
        _id: f._id,
        name: f.name,
        type: f.type,
        size: f.size,
        category: f.category,
        createdAt: f.createdAt
      }));
      res.json(listOnly);
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching files list' });
  }
});

// Get a specific file's full data (including the base64 data for viewing)
app.get('/api/files/:id', async (req, res) => {
  try {
    if (isMongoConnected) {
      const file = await FileModel.findById(req.params.id);
      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }
      res.json(file);
    } else {
      const files = readLocalFiles();
      const file = files.find((f: any) => f._id === req.params.id);
      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }
      res.json(file);
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching file content' });
  }
});

// Upload a new file
app.post('/api/files', async (req, res) => {
  try {
    const { name, type, size, data, category } = req.body;
    if (!name || !type || !size || !data) {
      return res.status(400).json({ error: 'Missing required file fields' });
    }
    
    if (isMongoConnected) {
      const newFile = await FileModel.create({
        name,
        type,
        size,
        data,
        category: category || 'other'
      });
      res.status(201).json({
        success: true,
        file: {
          _id: newFile._id,
          name: newFile.name,
          type: newFile.type,
          size: newFile.size,
          category: newFile.category,
          createdAt: newFile.createdAt
        }
      });
    } else {
      const files = readLocalFiles();
      const newId = new mongoose.Types.ObjectId().toString();
      const newFile = {
        _id: newId,
        name,
        type,
        size,
        data, // store base64 string
        category: category || 'other',
        createdAt: new Date().toISOString()
      };
      
      files.unshift(newFile);
      writeLocalFiles(files);
      
      res.status(201).json({
        success: true,
        file: {
          _id: newFile._id,
          name: newFile.name,
          type: newFile.type,
          size: newFile.size,
          category: newFile.category,
          createdAt: newFile.createdAt
        }
      });
    }
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ error: 'Server error uploading file' });
  }
});

// Delete a file by ID
app.delete('/api/files/:id', async (req, res) => {
  try {
    if (isMongoConnected) {
      const deletedFile = await FileModel.findByIdAndDelete(req.params.id);
      if (!deletedFile) {
        return res.status(404).json({ error: 'File not found' });
      }
      res.json({ success: true, message: 'File deleted successfully' });
    } else {
      const files = readLocalFiles();
      const index = files.findIndex((f: any) => f._id === req.params.id);
      if (index === -1) {
        return res.status(404).json({ error: 'File not found' });
      }
      files.splice(index, 1);
      writeLocalFiles(files);
      res.json({ success: true, message: 'File deleted successfully' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error deleting file' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
