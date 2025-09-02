const express = require('express');
const cors = require('cors');
const loginRouter = require('./router/login');
const signupRouter = require('./router/signup');
const profileRouter = require('./router/profile');
const doctorsRoutes = require('./router/doctors');

const app = express();

// CORS configuration
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
}));

// Make sure these are before your routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/login', loginRouter);
app.use('/api/signup', signupRouter);
app.use('/api/profile', profileRouter);
app.use('/api/doctors', doctorsRoutes);

const PORT = process.env.PORT || 5000;

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Internal Server Error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ 
        success: false, 
        error: 'مسیر مورد نظر یافت نشد' 
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
