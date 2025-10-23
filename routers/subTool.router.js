const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');
const subToolController = require('../controllers/subToolController');

router.get('/', subToolController.getAll);
router.get('/:id', subToolController.getById);
router.get('/parent/:parentId', subToolController.getByParentTool);

router.post('/', authenticateToken, checkRole('admin','manager'), subToolController.create);
router.put('/:id', authenticateToken, checkRole('admin','manager'), subToolController.update);
router.delete('/:id', authenticateToken, checkRole('admin','manager'), subToolController.delete);

router.delete('/:id/soft',authenticateToken, checkRole('admin','manager'), subToolController.softDelete);

router.post('/assign', authenticateToken, checkRole('admin','manager'), subToolController.assign);
router.post('/revoke', authenticateToken, checkRole('admin','manager'), subToolController.revoke);


module.exports = router;