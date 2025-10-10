const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');

router.post('/', authenticateToken, checkRole('admin','manager'), departmentController.addDepartment);
router.get('/', authenticateToken, departmentController.getAllDepartment);
router.get('/:id', authenticateToken, departmentController.getDepartmentById);
router.put('/:id', authenticateToken, checkRole('admin','manager'), departmentController.updateDepartment);
router.delete('/:id', authenticateToken, checkRole('admin'), departmentController.deleteDepartment);

module.exports = router;