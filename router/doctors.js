const express = require('express');
const router = express.Router();
const pool = require('../db');
//کار نمیکنه!!!
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT 
                id,
                Name,
                LastName,
                Role,
                specialty
            FROM users 
            WHERE Role = 'Doctor'
            ORDER BY LastName;
        `;

        const result = await pool.query(query);
        
        res.json({
            success: true,
            doctors: result.rows
        });

    } catch (err) {
        console.error('Error fetching doctors:', err);
        res.status(500).json({
            success: false,
            error: 'خطا در دریافت لیست پزشکان'
        });
    }
});

module.exports = router;