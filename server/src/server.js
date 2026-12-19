import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import runbookRoutes from './routes/runbookRoutes.js';
// TODO: Import `notFound` and `errorHandler` from './middleware/errorMiddleware.js'

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/runbooks', runbookRoutes);

// TODO: Mount centralized 404 and error-handling middleware here
// app.use(notFound);
// app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

// Export app so Supertest can import it without starting a duplicate listener
export { app };

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
