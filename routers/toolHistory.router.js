const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');
const toolHistoryController = require('../controllers/toolsHistoryController');

router.get('/', toolHistoryController.getAllHistory);
router.get('/stats', toolHistoryController.getHistoryStats);
router.get('/:id', toolHistoryController.getHistoryById);
router.get('/tool/:toolId', toolHistoryController.getHistoryByTool);
router.get('/employee/:employeeId', toolHistoryController.getHistoryByEmployee);

router.get('/upgrade-history', toolHistoryController.getUpgradeHistory);
router.get('/timeline/:toolId', toolHistoryController.getToolTimeline);
router.get('/subtool/:subToolId/history', toolHistoryController.getSubToolHistory);
router.get('/component/:componentId/history', toolHistoryController.getComponentHistory)


router.post('/', authenticateToken, checkRole('admin', 'manager'), toolHistoryController.createHistory);
router.put('/:id', authenticateToken, checkRole('admin','manager'), toolHistoryController.updateHistory);
router.delete('/:id', authenticateToken, checkRole('admin'), toolHistoryController.deleteHistory);


module.exports = router;
