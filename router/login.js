// login.js
const express = require('express');
const router = express.Router();
const client = require('../db');

router.post('/', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await client.query(
            'SELECT id, "Username", "Role", "Name", "LastName", "specialty", "Medical_ID" FROM users WHERE "Username" = $1 AND "Password" = $2',
            [username, Number(password)]
        );

        if (result.rows.length === 1) {
            const user = result.rows[0];
            console.log('Login result:', user);

            res.json({
                success: true,
                user: {
                    id: user.id,
                    Username: user.Username,
                    Role: user.Role,
                    Name: user.Name,
                    LastName: user.LastName,
                    specialty: user.specialty,
                    Medical_ID: user.Medical_ID
                }
            });
        } else {
            res.status(401).json({ error: 'نام کاربری یا رمز عبور اشتباه است' });
        }
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'خطای سرور' });
    }
});

module.exports = router;
