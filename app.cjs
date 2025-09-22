const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const jobsRouter = require('./routes/jobs.cjs');
const authRouter = require('./routes/auth.cjs');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect('mongodb://localhost:27017/jobportal', { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

app.use('/api/jobs', jobsRouter);
app.use('/api', authRouter);

app.listen(5000, () => console.log('Server running on port 5000'));

module.exports = app;