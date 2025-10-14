const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole')

router.get('/', authenticateToken, employeeController.getAllEmployees);
router.get('/search/:keyword', authenticateToken, employeeController.searchEmployees);
router.get('/:id', authenticateToken, employeeController.getEmployeeById);
router.post('/', authenticateToken, checkRole('admin','manager'), employeeController.createEmployee);
router.put('/:id', authenticateToken, checkRole('admin', 'manager'), employeeController.updateEmployee);
router.delete('/:id', authenticateToken, checkRole('admin'), employeeController.deleteEmployee);
router.delete('/:id/permanent', authenticateToken, checkRole('admin'), employeeController.permanentDeleteEmployee);

router.get('/export/excel',authenticateToken, checkRole('admin','manager'), employeeController.exportToExcel);
router.post('/import/excel',authenticateToken, checkRole('admin','manager'), employeeController.importFromExcel);

module.exports = router;