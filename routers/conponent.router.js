const express = require('express');
const router = express.Router();
const componentController = require('../controllers/conponentController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');

router.get('/', componentController.getAll);
router.get('/:id', componentController.getById);
router.get('/subtool/:subToolId', componentController.getBySubTool);
router.get('/full-config/:toolId', componentController.getFullConfiguration);

// Protected routes
router.post('/', authenticateToken, checkRole('admin','manager'), componentController.create);
router.put('/:id', authenticateToken, checkRole('admin','manager'), componentController.update);
router.delete('/:id', authenticateToken, checkRole('admin','manager'), componentController.delete);

// Upgrade
router.post('/upgrade', authenticateToken, checkRole('admin','manager'), componentController.upgradeComponent);

module.exports = router;