import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import studentRoutes from './src/routes/studentRoutes.js';

dotenv.config();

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