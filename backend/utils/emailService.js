import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

/**
 * Send an email (fire-and-forget, logs errors but never throws).
 * @param {string|string[]} to - recipient email(s)
 * @param {string} subject
 * @param {string} html - HTML body
 * @param {Array} attachments - Optional nodemailer attachments array
 */
export const sendEmail = (to, subject, html, attachments = []) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn('Email credentials not configured. Skipping email.');
        return;
    }

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: Array.isArray(to) ? to.join(', ') : to,
        subject,
        html,
        ...(attachments.length > 0 && { attachments }),
    };

    // Fire-and-forget
    transporter.sendMail(mailOptions)
        .then(info => console.log('Email sent:', info.messageId))
        .catch(err => console.error('Email send error:', err.message));
};

export default sendEmail;
