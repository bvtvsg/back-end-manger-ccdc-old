const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');
const subToolController = require('../controllers/subToolController');

// router.get('/', authenticateToken, checkRole('admin', 'manager'), subToolController.getAllSubTool);

// router.get('/:id', authenticateToken, checkRole('admin', 'manager'), subToolController.getSubToolById);

// router.post('/', authenticateToken, checkRole('admin', 'manager'), subToolController.createSubTool);

// router.put('/', authenticateToken, checkRole('admin', 'manager'), subToolController.updateSubTool);

// router.delete('/:id', authenticateToken, checkRole('admin', 'manager'), subToolController.deleteSubTool);

// router.get('/by-tool/:parentToolId', subToolController.getByParentTool);


router.post('/upgrade', authenticateToken, checkRole('admin', 'manager'), subToolController.upgradeComponent);
router.post('/remove', authenticateToken, checkRole('admin', 'manager'), subToolController.removeComponent);
router.post('/maintenance', authenticateToken, checkRole('admin', 'manager'), subToolController.maintenanceComponent);


module.exports = router;