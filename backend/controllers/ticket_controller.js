import pool from "../config.js";
import express from "express";
import fs from 'fs'
import path from "path";
import upload from "../middlewares/upload_middleware.js"
import sendEmail from "../utils/emailService.js";

// Helper: send email to all configured notification recipients on ticket creation
const notifyTicketCreated = async (ticket) => {
    try {
        const result = await pool.query(
            'SELECT email FROM email_notification_recipients WHERE active = true'
        );
        let emails = result.rows.map(r => r.email);
        
        if (ticket.requested_by) {
            const userResult = await pool.query(
                'SELECT email_address FROM user_master WHERE username = $1',
                [ticket.requested_by]
            );
            if (userResult.rows.length > 0 && userResult.rows[0].email_address) {
                emails.push(userResult.rows[0].email_address);
            }
        }

        if (emails.length === 0) return;
        emails = [...new Set(emails)];

        const subject = `New Ticket Created: ${ticket.title} (#${ticket.ticket_id})`;
        const html = `
            <div style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-top: 0;">New Ticket Created</h2>
                    <p style="font-size: 16px;">A new support ticket has been registered in the system.</p>
                    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; margin-top: 20px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr><td style="padding: 8px 0; font-weight: bold; width: 35%; color: #4b5563;">Ticket ID</td><td style="padding: 8px 0; color: #111827;">#${ticket.ticket_id}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Title</td><td style="padding: 8px 0; color: #111827;">${ticket.title}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Requested By</td><td style="padding: 8px 0; color: #111827;">${ticket.requested_by}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Priority</td><td style="padding: 8px 0;">
                                <span style="background-color: #fee2e2; color: #ef4444; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: capitalize;">${ticket.priority}</span>
                            </td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Status</td><td style="padding: 8px 0; color: #111827;">${ticket.status}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Organization</td><td style="padding: 8px 0; color: #111827;">${ticket.organization || '-'}</td></tr>
                        </table>
                    </div>
                </div>
            </div>
        `;
        sendEmail(emails, subject, html);
    } catch (err) {
        console.error('Error notifying ticket creation:', err.message);
    }
};

// Helper: send email to the assigned staff member
const notifyTicketAssigned = async (ticketId, assignedUsername) => {
    try {
        const ticketResult = await pool.query('SELECT * FROM ticket WHERE ticket_id = $1', [ticketId]);
        const ticket = ticketResult.rows[0];
        if (!ticket) return;

        const userResult = await pool.query(
            'SELECT email_address, name FROM user_master WHERE username = $1 OR username = $2',
            [assignedUsername, ticket.requested_by]
        );
        
        const emails = userResult.rows.map(row => row.email_address).filter(Boolean);
        if (emails.length === 0) return;
        const uniqueEmails = [...new Set(emails)];

        const subject = `Ticket Assigned: ${ticket.title} (#${ticket.ticket_id})`;
        const html = `
            <div style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-top: 0;">Ticket Assignment</h2>
                    <p style="font-size: 16px;">This ticket has been assigned to <strong>${assignedUsername}</strong>.</p>
                    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; margin-top: 20px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr><td style="padding: 8px 0; font-weight: bold; width: 35%; color: #4b5563;">Ticket ID</td><td style="padding: 8px 0; color: #111827;">#${ticket.ticket_id}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Title</td><td style="padding: 8px 0; color: #111827;">${ticket.title}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Priority</td><td style="padding: 8px 0;">
                                <span style="background-color: #fee2e2; color: #ef4444; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; text-transform: capitalize;">${ticket.priority}</span>
                            </td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Requested By</td><td style="padding: 8px 0; color: #111827;">${ticket.requested_by}</td></tr>
                        </table>
                    </div>
                </div>
            </div>
        `;
        let extractedPaths = [];
        if (typeof ticket.file_path === 'string') {
            try {
                extractedPaths = JSON.parse(ticket.file_path);
            } catch (e) {
                let str = ticket.file_path.trim();
                if (str.startsWith('{') && str.endsWith('}')) {
                    str = str.slice(1, -1);
                }
                extractedPaths = str.split(',').map(s => s.trim().replace(/^"|"$/g, ''));
            }
        } else if (Array.isArray(ticket.file_path)) {
            extractedPaths = ticket.file_path;
        }

        const attachments = [];
        extractedPaths.forEach(filePath => {
            if (!filePath) return;
            const normalizedPath = filePath.replace(/\\/g, '/');
            if (fs.existsSync(normalizedPath)) {
                attachments.push({
                    filename: path.basename(normalizedPath),
                    path: normalizedPath
                });
            } else {
                console.warn(`Attachment not found on disk: ${normalizedPath}`);
            }
        });

        sendEmail(uniqueEmails, subject, html, attachments);
    } catch (err) {
        console.error('Error notifying ticket assignment:', err.message);
    }
};

// Helper: send email to the ticket creator on general updates
const notifyTicketUpdated = async (ticketId, description, newStatus) => {
    try {
        const ticketResult = await pool.query('SELECT * FROM ticket WHERE ticket_id = $1', [ticketId]);
        const ticket = ticketResult.rows[0];
        if (!ticket) return;

        const userResult = await pool.query(
            'SELECT email_address, name FROM user_master WHERE username = $1',
            [ticket.requested_by]
        );
        if (userResult.rows.length === 0 || !userResult.rows[0].email_address) return;
        
        const { email_address, name } = userResult.rows[0];
        const subject = `Ticket Updated: ${ticket.title} (#${ticket.ticket_id})`;
        const html = `
            <div style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-top: 0;">Ticket Updated</h2>
                    <p style="font-size: 16px;">Hi ${name || ticket.requested_by},</p>
                    <p style="font-size: 15px; color: #4b5563;">There calculates to be an update on your ticket.</p>
                    
                    ${description ? `
                    <div style="background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 15px; margin: 20px 0; border-radius: 0 6px 6px 0;">
                        <h4 style="margin-top: 0; margin-bottom: 8px; color: #15803d;">Update Note:</h4>
                        <p style="margin: 0; color: #166534; line-height: 1.5;">${description}</p>
                    </div>
                    ` : ''}

                    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; margin-top: 20px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr><td style="padding: 8px 0; font-weight: bold; width: 35%; color: #4b5563;">Ticket ID</td><td style="padding: 8px 0; color: #111827;">#${ticket.ticket_id}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Title</td><td style="padding: 8px 0; color: #111827;">${ticket.title}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Current Status</td><td style="padding: 8px 0;">
                                <span style="background-color: #dbeafe; color: #1d4ed8; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${newStatus || ticket.status}</span>
                            </td></tr>
                        </table>
                    </div>
                </div>
            </div>
        `;
        sendEmail(email_address, subject, html);
    } catch (err) {
        console.error('Error notifying ticket update:', err.message);
    }
};

// Helper: send email to the ticket creator when ticket is closed/resolved
const notifyTicketClosed = async (ticketId, newStatus) => {
    try {
        const ticketResult = await pool.query('SELECT * FROM ticket WHERE ticket_id = $1', [ticketId]);
        const ticket = ticketResult.rows[0];
        if (!ticket) return;

        const usernamesToNotify = [ticket.requested_by];
        if (ticket.assigned_staff) usernamesToNotify.push(ticket.assigned_staff);

        const userResult = await pool.query(
            'SELECT email_address FROM user_master WHERE username = ANY($1::text[])',
            [usernamesToNotify]
        );
        
        const emails = userResult.rows.map(row => row.email_address).filter(Boolean);
        if (emails.length === 0) return;
        const uniqueEmails = [...new Set(emails)];

        const subject = `Your Ticket Has Been ${newStatus}: ${ticket.title} (#${ticket.ticket_id})`;
        const html = `
            <div style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-top: 0;">Ticket ${newStatus}</h2>
                    <p style="font-size: 16px;">The ticket has been marked as <strong>${newStatus}</strong>.</p>
                    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; margin-top: 20px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr><td style="padding: 8px 0; font-weight: bold; width: 35%; color: #4b5563;">Ticket ID</td><td style="padding: 8px 0; color: #111827;">#${ticket.ticket_id}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Title</td><td style="padding: 8px 0; color: #111827;">${ticket.title}</td></tr>
                            <tr style="border-top: 1px solid #f3f4f6;"><td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Status</td><td style="padding: 8px 0;">
                                <span style="background-color: #d1fae5; color: #059669; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${newStatus}</span>
                            </td></tr>
                        </table>
                    </div>
                </div>
            </div>
        `;
        sendEmail(uniqueEmails, subject, html);
    } catch (err) {
        console.error('Error notifying ticket closure:', err.message);
    }
};
const app = express();

// Ensure uploads directory exists
const __dirname = path.resolve();
const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

export const createTicketAdmin = async (req, res) => {
    const { Requested_by, Organization, Partner_code, Software_Name, Description, Priority, Category, Status, created_by, Title, Assigned_Staff } = req.body;
    const files = req.files;

    let uploadedFilePaths = [];

    try {
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const query = `
            INSERT INTO ticket
            (Requested_by, Organization, Partner_code, Software_Name, Category, Status,  Title, Priority, Description, created_by, created_time, assigned_staff) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *;
        `;
        const values = [Requested_by, Organization, Partner_code, Software_Name, Category, Status, Title, Priority, Description, created_by, created_time, Assigned_Staff];

        const { rows } = await pool.query(query, values);
        const ticket_id = rows[0].ticket_id;

        if (files && files.length > 0) {
            const filePaths = [];
            files.forEach(file => {
                const finalPath = path.join(uploadDir, file.filename);
                fs.renameSync(file.path, finalPath);
                filePaths.push(finalPath);
                uploadedFilePaths.push(finalPath);
            });

            const updateQuery = `
                UPDATE ticket
                SET File_Path = $1
                WHERE ticket_id = $2
                RETURNING *;
            `;
            const updateValues = [filePaths, ticket_id];
            const { rows: updatedRows } = await pool.query(updateQuery, updateValues);

            notifyTicketCreated(updatedRows[0]);
            return res.json({ success: true, ticket: updatedRows[0] });
        }

        notifyTicketCreated(rows[0]);
        res.json({ success: true, ticket: rows[0] });
    } catch (error) {
        uploadedFilePaths.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        if (error.code === '23505') {
            res.status(409).json({ success: false, message: 'Ticket already exists' });
        } else {
            console.error('Error inserting into Ticket_Master:', error);
            res.status(500).json({ success: false, error: 'Internal Server Error' });
        }
    }
};

export const createTicketUser = async (req, res) => {
    const { Requested_by, Organization, Partner_code, Software_Name, Description, Priority, Category, Status, created_by, Title } = req.body;
    const files = req.files;

    let uploadedFilePaths = [];

    try {
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        // Debug logging
        console.log('Request body:', req.body);
        console.log('Values:', { Requested_by, Organization, Partner_code, Software_Name, Status, Title, Priority, Category, Description, created_by, created_time });

        const query = `
            INSERT INTO ticket
            (Requested_by, Organization, Partner_code, Software_Name, Status, Title, Priority, Category, Description, created_by, created_time) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *;
        `;
        const values = [Requested_by, Organization, Partner_code, Software_Name, Status, Title, Priority, Category, Description, created_by, created_time];

        console.log('SQL Query:', query);
        console.log('Values array:', values);

        const { rows } = await pool.query(query, values);
        const ticket_id = rows[0].ticket_id;
        if (files && files.length > 0) {
            const filePaths = [];
            files.forEach(file => {
                const finalPath = path.join(uploadDir, file.filename);
                fs.renameSync(file.path, finalPath);
                filePaths.push(finalPath);
                uploadedFilePaths.push(finalPath);
            });

            const updateQuery = `
                UPDATE ticket
                SET File_Path = $1
                WHERE ticket_id = $2
                RETURNING *;
            `;
            const updateValues = [filePaths, ticket_id];
            const { rows: updatedRows } = await pool.query(updateQuery, updateValues);

            notifyTicketCreated(updatedRows[0]);
            return res.json({ success: true, ticket: updatedRows[0] });
        }

        notifyTicketCreated(rows[0]);
        res.json({ success: true, ticket: rows[0] });
    } catch (error) {
        uploadedFilePaths.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        if (error.code === '23505') {
            res.status(409).json({ success: false, message: 'Ticket already exists' });
        } else {
            console.error('Error inserting into Ticket_Master:', error);
            res.status(500).json({ success: false, error: 'Internal Server Error' });
        }
    }
};

export const createTicketHelpdesk = async (req, res) => {
    const { Requested_by, Organization, Partner_code, Software_Name, Description, Priority, Category, Status, created_by, Title, Assigned_Staff } = req.body;
    const files = req.files;

    let uploadedFilePaths = [];

    try {
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const query = `
            INSERT INTO ticket
            (Requested_by, Organization, Partner_code, Software_Name, Category, Status,  Title, Priority, Description, created_by, created_time, assigned_staff) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *;
        `;
        const values = [Requested_by, Organization, Partner_code, Software_Name, Category, Status, Title, Priority, Description, created_by, created_time, Assigned_Staff];

        const { rows } = await pool.query(query, values);
        const ticket_id = rows[0].ticket_id;
        if (files && files.length > 0) {
            const filePaths = [];
            files.forEach(file => {
                const finalPath = path.join(uploadDir, file.filename);
                fs.renameSync(file.path, finalPath);
                filePaths.push(finalPath);
                uploadedFilePaths.push(finalPath);
            });

            const updateQuery = `
                UPDATE ticket
                SET File_Path = $1
                WHERE ticket_id = $2
                RETURNING *;
            `;
            const updateValues = [filePaths, ticket_id];
            const { rows: updatedRows } = await pool.query(updateQuery, updateValues);

            notifyTicketCreated(updatedRows[0]);
            return res.json({ success: true, ticket: updatedRows[0] });
        }

        notifyTicketCreated(rows[0]);
        res.json({ success: true, ticket: rows[0] });
    } catch (error) {
        uploadedFilePaths.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        if (error.code === '23505') {
            res.status(409).json({ success: false, message: 'Ticket already exists' });
        } else {
            console.error('Error inserting into Ticket_Master:', error);
            res.status(500).json({ success: false, error: 'Internal Server Error' });
        }
    }
};

export const getTicketsAdmin = async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM Ticket where status != 'Closed' ORDER BY created_time DESC");
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getTicketsHelpdesk = async (req, res) => {
    try {
        const query = "SELECT * FROM Ticket where status != 'Closed' ORDER BY created_time DESC";
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getTicketsUser = async (req, res) => {
    const { username } = req.params;
    try {
        const query = "SELECT * FROM Ticket where (requested_by = $1 OR created_by = $1) AND status != 'Closed' ORDER BY created_time DESC";
        const value = [username];
        const result = await pool.query(query, value);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getClosedAndWithdrawnTicketsAdmin = async (req, res) => {
    try {
        const query = "SELECT * FROM Ticket WHERE status IN ('Closed', 'Withdraw') ORDER BY created_time DESC";
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching closed and withdrawn tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getClosedAndWithdrawnTicketsUser = async (req, res) => {
    const { username } = req.params;
    try {
        const query = "SELECT * FROM Ticket WHERE (requested_by = $1 OR created_by = $1) AND status IN ('Closed', 'Withdraw') ORDER BY created_time DESC";
        const value = [username];
        const result = await pool.query(query, value);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching closed and withdrawn tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getClosedAndWithdrawnTicketsHelpdesk = async (req, res) => {
    try {
        const query = "SELECT * FROM Ticket WHERE status IN ('Closed', 'Withdraw') ORDER BY created_time DESC";
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching closed and withdrawn tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getClosedAndWithdrawnTicketsHelpdeskVendor = async (req, res) => {
    const { partnerCode } = req.params;
    try {
        const query = "SELECT * FROM Ticket WHERE partner_code = $1 AND status IN ('Closed', 'Withdraw') ORDER BY created_time DESC";
        const values = [partnerCode];
        const result = await pool.query(query, values);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching closed and withdrawn tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getAssignStaff = async (req, res) => {
    try {
        const query = "SELECT * FROM Ticket where assigned_staff IS NULL ORDER BY created_time DESC";
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching tickets:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const assignStaffHelpdesk = async (req, res) => {
    const { ticket_id } = req.params;
    const { Assigned_Staff, Category, Status } = req.body;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const ticketUpdateQuery = `
            UPDATE ticket
            SET assigned_staff = $1, category = $2, status = $3
            WHERE Ticket_Id = $4
        `;
        const ticketUpdateValues = [Assigned_Staff, Category, Status, ticket_id];
        await client.query(ticketUpdateQuery, ticketUpdateValues);

        await client.query('COMMIT');
        // Notify the assigned staff
        if (Assigned_Staff) {
            notifyTicketAssigned(ticket_id, Assigned_Staff);
        }
        res.json({ success: true });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error processing update:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    } finally {
        client.release();
    }
};

export const updateTicketAdmin = async (req, res) => {
    const { ticket_id } = req.params;
    const {
        Assigned_Staff, Status, updated_by,
        escalate, escalate_to, Update_Description, Technical_Description
    } = req.body;

    const files = req.files;

    let uploadedFilePaths = [];

    const client = await pool.connect();

    try {
        const updated_time = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        await client.query('BEGIN');

        // Fetch current file paths and existing state from the ticket
        const currentTicketQuery = `
            SELECT File_Path, assigned_staff, status FROM ticket
            WHERE Ticket_Id = $1
        `;
        const { rows: currentTicketRows } = await client.query(currentTicketQuery, [ticket_id]);
        const oldTicket = currentTicketRows[0] || {};
        let existingFilePaths = oldTicket.File_Path || [];
        if (typeof existingFilePaths === 'string') {
            existingFilePaths = [existingFilePaths];
        }

        let newFilePaths = [];
        if (files && files.length > 0) {
            files.forEach(file => {
                const finalPath = path.join(uploadDir, file.filename);
                fs.renameSync(file.path, finalPath);
                newFilePaths.push(finalPath);
                uploadedFilePaths.push(finalPath); // Add to cleanup list
            });
        }
        const combinedFilePaths = [...existingFilePaths, ...newFilePaths];

        const ticketUpdateQuery = `
            UPDATE ticket
            SET Status = $1, updated_by = $2, updated_time = $3, assigned_staff = $4, file_path = $5
            WHERE Ticket_Id = $6
        `;
        const staffToAssign = (escalate && escalate_to) ? escalate_to : Assigned_Staff;
        const ticketUpdateValues = [Status, updated_by, updated_time, staffToAssign, combinedFilePaths, ticket_id];
        await client.query(ticketUpdateQuery, ticketUpdateValues);

        const insertEscalationQuery = `
            INSERT INTO ticket_update (ticket_id, escalate, escalate_to, user_description, technical_description, created_by, created_time)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        const insertEscalationValues = [ticket_id, escalate, escalate_to, Update_Description, Technical_Description, updated_by, created_time];
        await client.query(insertEscalationQuery, insertEscalationValues); // Use client.query for consistency within transaction

        await client.query('COMMIT');
        // Send appropriate notifications based on state changes
        const isClosed = Status && (Status.toLowerCase() === 'closed' || Status.toLowerCase() === 'resolved');
        const oldIsClosed = oldTicket.status && (oldTicket.status.toLowerCase() === 'closed' || oldTicket.status.toLowerCase() === 'resolved');
        
        if (isClosed && !oldIsClosed) {
            notifyTicketClosed(ticket_id, Status);
        } else if (!isClosed) {
            const newlyAssigned = staffToAssign && staffToAssign !== oldTicket.assigned_staff;
            if (newlyAssigned) {
                notifyTicketAssigned(ticket_id, staffToAssign);
            }
            
            const hasDesc = Update_Description;
            const statusChanged = Status && Status !== oldTicket.status;
            
            if (hasDesc || statusChanged) {
                notifyTicketUpdated(ticket_id, Update_Description, Status);
            }
        }
        res.json({ success: true });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error processing update:', err);

        // Clean up newly uploaded files if an error occurs
        uploadedFilePaths.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        res.status(500).json({ success: false, message: 'Internal server error' });
    } finally {
        client.release();
    }
};

export const updateTicketHelpdesk = async (req, res) => {
    const { ticket_id } = req.params;
    const {
        Assigned_Staff, Status, updated_by,
        escalate, escalate_to, Update_Description, Technical_Description
    } = req.body;

    const files = req.files;

    let uploadedFilePaths = [];

    const client = await pool.connect();

    try {
        const updated_time = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await client.query('BEGIN');

        // Fetch current file paths and existing state from the ticket
        const currentTicketQuery = `
            SELECT File_Path, assigned_staff, status FROM ticket
            WHERE Ticket_Id = $1
        `;
        const { rows: currentTicketRows } = await client.query(currentTicketQuery, [ticket_id]);
        const oldTicket = currentTicketRows[0] || {};
        let existingFilePaths = oldTicket.File_Path || [];
        if (typeof existingFilePaths === 'string') {
            existingFilePaths = [existingFilePaths];
        }

        let newFilePaths = [];
        if (files && files.length > 0) {
            files.forEach(file => {
                const finalPath = path.join(uploadDir, file.filename);
                fs.renameSync(file.path, finalPath);
                newFilePaths.push(finalPath);
                uploadedFilePaths.push(finalPath); // Add to cleanup list
            });
        }
        const combinedFilePaths = [...existingFilePaths, ...newFilePaths];

        const ticketUpdateQuery = `
            UPDATE ticket
            SET Status = $1, updated_by = $2, updated_time = $3, assigned_staff = $4, file_path = $5
            WHERE Ticket_Id = $6
        `;
        const staffToAssign = (escalate && escalate_to) ? escalate_to : Assigned_Staff;
        const ticketUpdateValues = [Status, updated_by, updated_time, staffToAssign, combinedFilePaths, ticket_id];
        await client.query(ticketUpdateQuery, ticketUpdateValues);

        const insertEscalationQuery = `
            INSERT INTO ticket_update (ticket_id, escalate, escalate_to, user_description, technical_description, created_by, created_time)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        const insertEscalationValues = [ticket_id, escalate, escalate_to, Update_Description, Technical_Description, updated_by, created_time];
        await client.query(insertEscalationQuery, insertEscalationValues);

        await client.query('COMMIT');
        // Send appropriate notifications based on state changes
        const isClosed = Status && (Status.toLowerCase() === 'closed' || Status.toLowerCase() === 'resolved');
        const oldIsClosed = oldTicket.status && (oldTicket.status.toLowerCase() === 'closed' || oldTicket.status.toLowerCase() === 'resolved');
        
        if (isClosed && !oldIsClosed) {
            notifyTicketClosed(ticket_id, Status);
        } else if (!isClosed) {
            const newlyAssigned = staffToAssign && staffToAssign !== oldTicket.assigned_staff;
            if (newlyAssigned) {
                notifyTicketAssigned(ticket_id, staffToAssign);
            }
            
            const hasDesc = Update_Description;
            const statusChanged = Status && Status !== oldTicket.status;
            
            if (hasDesc || statusChanged) {
                notifyTicketUpdated(ticket_id, Update_Description, Status);
            }
        }
        res.json({ success: true });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error processing update:', err);

        uploadedFilePaths.forEach(filePath => {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        });

        res.status(500).json({ success: false, message: 'Internal server error' });
    } finally {
        client.release();
    }
};

export const getTicketByFilePathAdmin = async (req, res) => {
    const File_Path = req.params.File_Path;
    try {
        const query = `
            SELECT * FROM ticket
            WHERE $1 = ANY(file_path);
        `;
        const values = [File_Path];

        const { rows } = await pool.query(query, values);

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }

        res.json({ success: true, ticket: rows[0] });
    } catch (error) {
        console.error('Error fetching ticket:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const updateTicket = async (req, res) => {
    const { ticket_id } = req.params;
    const {
        Assigned_Staff, Status, updated_by,
        escalate, escalate_to, Update_Description, Technical_Description
    } = req.body;

    const client = await pool.connect();

    try {
        const updated_time = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        await client.query('BEGIN');

        const currentTicketQuery = `SELECT assigned_staff, status FROM ticket WHERE Ticket_Id = $1`;
        const { rows: currentTicketRows } = await client.query(currentTicketQuery, [ticket_id]);
        const oldTicket = currentTicketRows[0] || {};

        const ticketUpdateQuery = `
            UPDATE ticket
            SET Status = $1, updated_by = $2, updated_time = $3, assigned_staff = $4
            WHERE Ticket_Id = $5
        `;
        const staffToAssign = (escalate && escalate_to) ? escalate_to : Assigned_Staff;
        const ticketUpdateValues = [Status, updated_by, updated_time, staffToAssign, ticket_id];
        await client.query(ticketUpdateQuery, ticketUpdateValues);

        const insertEscalationQuery = `
            INSERT INTO ticket_update (ticket_id, escalate, escalate_to, user_description, technical_description, created_by, created_time)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        const insertEscalationValues = [ticket_id, escalate, escalate_to, Update_Description, Technical_Description, updated_by, created_time];
        await client.query(insertEscalationQuery, insertEscalationValues); // Use client.query for consistency within transaction

        await client.query('COMMIT');
        // Send appropriate notifications based on state changes
        const isClosed = Status && (Status.toLowerCase() === 'closed' || Status.toLowerCase() === 'resolved');
        const oldIsClosed = oldTicket.status && (oldTicket.status.toLowerCase() === 'closed' || oldTicket.status.toLowerCase() === 'resolved');
        
        if (isClosed && !oldIsClosed) {
            notifyTicketClosed(ticket_id, Status);
        } else if (!isClosed) {
            const newlyAssigned = staffToAssign && staffToAssign !== oldTicket.assigned_staff;
            if (newlyAssigned) {
                notifyTicketAssigned(ticket_id, staffToAssign);
            }
            
            const hasDesc = Update_Description;
            const statusChanged = Status && Status !== oldTicket.status;
            
            if (hasDesc || statusChanged) {
                notifyTicketUpdated(ticket_id, Update_Description, Status);
            }
        }
        res.json({ success: true });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error processing update:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    } finally {
        client.release();
    }
};

export const withdrawTicket = async (req, res) => {
    const { ticket_id } = req.params;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Get the current time for the update
        const updated_time = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const created_time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        // Update ticket status to Closed
        const ticketUpdateQuery = `
            UPDATE ticket
            SET status = 'Withdraw', 
                updated_time = $1
            WHERE ticket_id = $2
            RETURNING *;
        `;
        const ticketUpdateValues = [updated_time, ticket_id];
        const updatedTicket = await client.query(ticketUpdateQuery, ticketUpdateValues);

        // Add an entry in ticket_update table to record the withdrawal
        const insertUpdateQuery = `
            INSERT INTO ticket_update 
            (ticket_id, user_description, created_by, created_time)
            VALUES ($1, $2, $3, $4)
        `;
        const insertUpdateValues = [
            ticket_id,
            'Ticket withdrawn',
            updatedTicket.rows[0].requested_by,
            created_time
        ];
        await client.query(insertUpdateQuery, insertUpdateValues);

        await client.query('COMMIT');
        notifyTicketClosed(ticket_id, 'Withdrawn');
        res.json({ success: true, message: 'Ticket withdrawn successfully' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Error processing withdrawal:', err);
        res.status(500).json({ success: false, message: 'Internal server error' });
    } finally {
        client.release();
    }
};

export const getTicketUpdates = async (req, res) => {
    const { ticket_id } = req.params;
    try {
        const query = 'SELECT * FROM ticket_update WHERE ticket_id = $1 ORDER BY created_time DESC';
        const values = [ticket_id];
        const result = await pool.query(query, values);
        res.json({ success: true, updates: result.rows });
    } catch (error) {
        console.error('Error fetching updates:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export const getWithdrawnUpdates = async (req, res) => {
    const { ticket_id } = req.params;
    try {
        const query = 'SELECT * FROM ticket_update WHERE ticket_id = $1 ORDER BY created_time DESC';
        const values = [ticket_id];
        const result = await pool.query(query, values);
        res.json({ success: true, updates: result.rows });
    } catch (error) {
        console.error('Error fetching withdrawn updates:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Get tickets assigned to a specific helpdesk vendor (by username)
export const getTicketsHelpdeskVendorAssigned = async (req, res) => {
    const { username } = req.params;
    try {
        const query = "SELECT * FROM Ticket WHERE assigned_staff = $1 AND status != 'Closed' ORDER BY created_time DESC";
        const values = [username];
        const result = await pool.query(query, values);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching assigned tickets for helpdesk vendor:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

// Ticket statistics for dashboard
export const getTicketStats = async (req, res) => {
    try {
        console.log('Dashboard stats req.user:', req.user);
        if (!req.user || !req.user.role) {
            return res.status(400).json({ success: false, error: 'User role not found in token' });
        }
        const role = req.user.role;
        const username = req.user.username;
        let whereClause = '';
        let values = [];
        if (role === 'Partner' || role === 'Orbis' || role === 'User' || role === 'Helpdesk-Vendor') {
            if (!username) {
                return res.status(400).json({ success: false, error: 'Username not found in token' });
            }
            whereClause = 'WHERE (requested_by = $1 OR created_by = $1)';
            values = [username];
        }
        // Get all statuses from Status_Master
        const statusMasterResult = await pool.query("SELECT status FROM Status_Master WHERE status_activity = 'True'");
        const allStatuses = statusMasterResult.rows.map(row => row.status);
        // Get all tickets for this user/role
        const baseQuery = `SELECT status, priority FROM ticket ${whereClause}`;
        const result = await pool.query(baseQuery, values);
        const rows = result.rows;
        // Count by status
        const statusCounts = {};
        allStatuses.forEach(status => {
            statusCounts[status] = 0;
        });
        rows.forEach(row => {
            if (row.status && statusCounts.hasOwnProperty(row.status)) {
                statusCounts[row.status]++;
            }
        });
        // Priority counts (unchanged)
        const priorityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
        let total = rows.length;
        rows.forEach(row => {
            if (row.priority && row.priority.toLowerCase() === 'critical') priorityCounts.critical++;
            else if (row.priority && row.priority.toLowerCase() === 'high') priorityCounts.high++;
            else if (row.priority && row.priority.toLowerCase() === 'medium') priorityCounts.medium++;
            else if (row.priority && row.priority.toLowerCase() === 'low') priorityCounts.low++;
        });
        res.json({
            total,
            statusCounts,
            critical: priorityCounts.critical,
            high: priorityCounts.high,
            medium: priorityCounts.medium,
            low: priorityCounts.low
        });
    } catch (error) {
        console.error('Error fetching ticket stats:', error);
        res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
};

export default app;