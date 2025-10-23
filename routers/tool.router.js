const express = require('express');
const router = express.Router();
const toolController = require('../controllers/toolController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');

router.get('/deleted',authenticateToken, checkRole('admin','manager'), toolController.getDeletedTools);
router.get('/',authenticateToken, toolController.getAllTools);
router.get('/:id',authenticateToken, toolController.getToolById);
router.post('/', authenticateToken, checkRole('manager','admin'), toolController.createTool);
router.put('/:id', authenticateToken, checkRole('admin', 'manager'), toolController.updateTool);
router.delete('/:id', authenticateToken, checkRole('admin', 'manager'), toolController.deleteTool);
router.delete('/:id/soft', authenticateToken, checkRole('admin','manager'), toolController.softDelete);
router.patch('/:id/restore',authenticateToken, checkRole('admin','manager'), toolController.restoreTool);



router.post('/assign', authenticateToken, checkRole('admin', 'manager'), toolController.assignTool);
router.post('/revoke', authenticateToken, checkRole('admin', 'manager'), toolController.revokeTool);

router.get('/statistics', authenticateToken, checkRole('admin','manager'), toolController.getToolStatistics);
router.get('/employee/:employeeId', authenticateToken, checkRole('admin','manager'), toolController.getToolsByEmployee);

module.exports = router;


