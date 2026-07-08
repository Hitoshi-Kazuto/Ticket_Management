import pool from "../config.js";

// Get Admin and Helpdesk users eligible for notifications
export const getEligibleUsers = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT username, name, email_address, role FROM user_master WHERE role IN ('Admin', 'Helpdesk') AND active_status = 'True' AND email_address IS NOT NULL ORDER BY name ASC"
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching eligible users:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Get all active notification recipients
export const getRecipients = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM email_notification_recipients ORDER BY id ASC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching recipients:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Add a new recipient
export const addRecipient = async (req, res) => {
    const { name, email } = req.body;
    if (!name || !email) {
        return res.status(400).json({ success: false, error: 'Name and email are required' });
    }
    try {
        const result = await pool.query(
            'INSERT INTO email_notification_recipients (name, email) VALUES ($1, $2) RETURNING *',
            [name, email]
        );
        res.json({ success: true, recipient: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ success: false, error: 'Recipient already exists' });
        }
        console.error('Error adding recipient:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Update a recipient
export const updateRecipient = async (req, res) => {
    const { id } = req.params;
    const { name, email } = req.body;
    try {
        const result = await pool.query(
            'UPDATE email_notification_recipients SET name = $1, email = $2 WHERE id = $3 RETURNING *',
            [name, email, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Recipient not found' });
        }
        res.json({ success: true, recipient: result.rows[0] });
    } catch (error) {
        console.error('Error updating recipient:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Remove (soft-delete) a recipient
export const removeRecipient = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE email_notification_recipients SET active = false WHERE id = $1 RETURNING *',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Recipient not found' });
        }
        res.json({ success: true });
    } catch (error) {
        console.error('Error removing recipient:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Activate a recipient
export const activateRecipient = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            'UPDATE email_notification_recipients SET active = true WHERE id = $1 RETURNING *',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Recipient not found' });
        }
        res.json({ success: true });
    } catch (error) {
        console.error('Error activating recipient:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};
