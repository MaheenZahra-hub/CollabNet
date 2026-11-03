import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createRequire } from 'module';

dotenv.config();

const require = createRequire(import.meta.url);
const studentRoutes = require('./routes/studentRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Base health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'CollabNet API is active' });
});

// Student & Collaboration Endpoints
app.use('/api/students', studentRoutes);

app.listen(PORT, () => {
  console.log(`CollabNet backend running on http://localhost:${PORT}`);
});