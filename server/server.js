require('dotenv').config();

const express = require('express');
const cors = require('cors');
const courseRouter = require('./routes/courses');
const completionsRouter = require('./routes/completions');

const app = express();

app.use(cors({origin: process.env.CLIENT_ORIGIN}));
app.use(express.json());

app.use('/api', courseRouter);
app.use('/api', completionsRouter);

app.use((req, res) => {
    res.status(404).json({error: 'Route Not Found'});
})

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);
})