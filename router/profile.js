const express = require('express');
const router = express.Router();
const client = require('../db');




//فقط دریافت اطلاعات کاربر کار میکنه! 







// دریافت اطلاعات پروفایل کاربر
router.get('/:id', async (req, res) => {
    try {
        const result = await client.query(
            'SELECT id, "Username", "Role", "Name", "LastName", "specialty", "Medical_ID" FROM users WHERE id = $1',
            [req.params.id]
        );

        if (result.rows.length > 0) {
            const user = result.rows[0];
            res.json({
                success: true,
                user: user
            });
        } else {
            res.status(404).json({ error: 'کاربر یافت نشد' });
        }
    } catch (err) {
        res.status(500).json({ error: 'خطای سرور' });
    }
});

// دریافت ساعات کاری یک پزشک
router.get('/:id/schedule', async (req, res) => {
    try {
        const result = await client.query(
            'SELECT * FROM drSchedule WHERE Doctor_ID = $1 ORDER BY Slot_Date, Slot_Time',
            [req.params.id]
        );
        res.json({ slots: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'خطای سرور' });
    }
});

// دریافت و ثبت ساعات کاری
router.post('/schedule', async (req, res) => {
    try {
        const { date, startTime, endTime, doctorId } = req.body;

        // Validate required fields
        if (!date || !startTime || !endTime || !doctorId) {
            return res.status(400).json({
                success: false,
                error: 'همه فیلدها الزامی هستند'
            });
        }

        await client.query('BEGIN');

        // تولید اسلات‌های 30 دقیقه‌ای
        const start = new Date(`${date}T${startTime}`);
        const end = new Date(`${date}T${endTime}`);
        
        let current = new Date(start);
        while (current < end) {
            await client.query(
                'INSERT INTO drSchedule (Doctor_ID, Slot_Date, Slot_Time, Is_Booked) VALUES ($1, $2, $3, false)',
                [
                    doctorId,
                    date,
                    current.toTimeString().slice(0, 5)
                ]
            );
            current.setMinutes(current.getMinutes() + 30);
        }

        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            message: 'ساعات کاری با موفقیت ثبت شد' 
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error saving schedule:', err);
        res.status(500).json({ 
            success: false, 
            error: 'خطای سرور در ثبت ساعات کاری' 
        });
    }
});

// دریافت نوبت‌های یک پزشک
router.get('/:id/appointments', async (req, res) => {
    const { date } = req.query;
    let query = `
        SELECT a.*, u.Name as patient_name, u.LastName as patient_lastname,
        ds.Slot_Date, ds.Slot_Time
        FROM Appointments a
        JOIN drSchedule ds ON a.Slot_ID = ds.ID
        JOIN users u ON a.Patient_ID = u.id
        WHERE ds.Doctor_ID = $1
    `;
    const params = [req.params.id];

    if (date) {
        query += ' AND ds.Slot_Date = $2';
        params.push(date);
    }

    query += ' ORDER BY ds.Slot_Date, ds.Slot_Time';

    try {
        const result = await client.query(query, params);
        res.json({ appointments: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'خطای سرور' });
    }
});

// رزرو نوبت توسط بیمار
router.post('/appointments', async (req, res) => {
    const { slotId } = req.body;
    const patientId = req.user.id;

    try {
        // بررسی در دسترس بودن اسلات
        const slotCheck = await client.query(
            'SELECT * FROM drSchedule WHERE ID = $1 AND Is_Booked = false',
            [slotId]
        );

        if (slotCheck.rows.length === 0) {
            return res.status(400).json({ error: 'این زمان در دسترس نیست' });
        }

        await client.query('BEGIN');

        // ثبت نوبت
        await client.query(
            'INSERT INTO Appointments (Slot_ID, Patient_ID, Status) VALUES ($1, $2, $3)',
            [slotId, patientId, 'Pending']
        );

        // به‌روزرسانی وضعیت اسلات
        await client.query(
            'UPDATE drSchedule SET Is_Booked = true, Patient_ID = $1 WHERE ID = $2',
            [patientId, slotId]
        );

        await client.query('COMMIT');
        res.json({ success: true, message: 'نوبت با موفقیت ثبت شد' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'خطای سرور' });
    }
});

// تغییر وضعیت نوبت توسط پزشک
router.put('/appointments/:id/status', async (req, res) => {
    const { status } = req.body;
    const appointmentId = req.params.id;

    if (!['Approved', 'Rejected'].includes(status)) {
        return res.status(400).json({ error: 'وضعیت نامعتبر است' });
    }

    try {
        await client.query('BEGIN');

        const appointmentResult = await client.query(
            `UPDATE Appointments 
             SET Status = $1 
             WHERE ID = $2
             RETURNING Slot_ID`,
            [status, appointmentId]
        );

        if (appointmentResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'نوبت یافت نشد' });
        }

        await client.query(
            'UPDATE drSchedule SET Is_Confirmed = $1 WHERE ID = $2',
            [status === 'Approved', appointmentResult.rows[0].Slot_ID]
        );

        await client.query('COMMIT');
        res.json({ 
            success: true, 
            message: status === 'Approved' ? 'نوبت تایید شد' : 'نوبت رد شد' 
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'خطای سرور' });
    }
});

module.exports = router;