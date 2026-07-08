import express from 'express';
import {
    getRecipients,
    addRecipient,
    updateRecipient,
    removeRecipient,
    activateRecipient,
    getEligibleUsers
} from '../controllers/notification_controller.js';

const router = express.Router();

router.get('/users', getEligibleUsers);
router.get('/', getRecipients);
router.post('/', addRecipient);
router.put('/:id', updateRecipient);
router.delete('/:id', removeRecipient);
router.post('/activate/:id', activateRecipient);

export default router;
