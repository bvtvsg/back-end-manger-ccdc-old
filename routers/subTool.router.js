const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole');
const subToolController = require('../controllers/subToolController');

// router.get('/', subToolController.getAllSubTools);


// router.get('/:id', subToolController.getSubToolById);


// router.post('/',authenticateToken, checkRole('admin','manager'), subToolController.createSubTool);


// router.put('/:id',authenticateToken, checkRole('admin','manager'), subToolController.updateSubTool);


// router.delete('/:id',authenticateToken, checkRole('admin','manager'), subToolController.deleteSubTool);


router.get('/', subToolController.getAll);
router.get('/:id', subToolController.getById);
router.get('/parent/:parentId', subToolController.getByParentTool);

// Protected routes
router.post('/', authenticateToken, checkRole('admin','manager'), subToolController.create);
router.put('/:id', authenticateToken, checkRole('admin','manager'), subToolController.update);
router.delete('/:id', authenticateToken, checkRole('admin','manager'), subToolController.delete);

// Assign/Revoke
router.post('/assign', authenticateToken, checkRole('admin','manager'), subToolController.assign);
router.post('/revoke', authenticateToken, checkRole('admin','manager'), subToolController.revoke);


module.exports = router;