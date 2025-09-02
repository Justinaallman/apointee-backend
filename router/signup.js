// signup.js
const express = require('express');
const router = express.Router();
const client = require('../db');
//متاسفانه فقط لاگین میتونیم بکنیم
router.post('/', async (req, res) => {
    try {
        const { 
            name, 
            lastName, 
            role, 
            gender, 
            username, 
            password,
            medical_ID,
            specialty 
        } = req.body;

        // Start transaction
        await client.query('BEGIN');

        // Insert into users table - note the column names matching DB schema
        const userResult = await client.query(
            `INSERT INTO users (
                Name, 
                LastName, 
                Role, 
                gender
                Username, 
                Password
            ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING ID`,
            [name, lastName, role, gender, username, password]
        );

        const userId = userResult.rows[0].id;

        // If doctor, insert additional info
        if (role.toLowerCase() === 'doctor') {
            await client.query(
                `INSERT INTO doctors (
                    User_ID, 
                    Medical_ID, 
                    Specialty
                ) VALUES ($1, $2, $3)`,
                [userId, medical_ID, specialty]
            );
        }

        await client.query('COMMIT');

        res.json({ 
            success: true, 
            message: 'ثبت‌نام با موفقیت انجام شد' 
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Signup error:', err);
        
        if (err.code === '23505') { // Unique violation
            res.status(400).json({ 
                error: 'نام کاربری قبلاً استفاده شده است' 
            });
        } else {
            res.status(500).json({ 
                error: 'خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.' 
            });
        }
    }
});

module.exports = router;
