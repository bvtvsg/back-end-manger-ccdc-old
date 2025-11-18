const express = require('express');
const router = express.Router();
const positionController = require('../controllers/positionController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');

router.post('/',authenticateToken, checkRole('admin','manager'), positionController.createPosition);
router.get('/', positionController.getAllPositions);
router.get('/:id', positionController.getPositionById);
router.put('/:id',authenticateToken, checkRole('admin','manager'), positionController.updatePosition);
router.delete('/:id',authenticateToken, checkRole('admin','manager'), positionController.deletePosition);

router.get('/department/:departmentId', positionController.getPositionByDepartment);
router.patch('/:id/toggle-status',authenticateToken, checkRole('admin','manager'), positionController.togglePositionStatus);


module.exports = router;