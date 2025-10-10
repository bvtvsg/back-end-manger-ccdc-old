const express = require('express');
const router = express.Router();
const branchController = require('../controllers/branchController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole')

router.get('/', authenticateToken, branchController.getAllBranches);
router.get('/:id', authenticateToken, branchController.getBranchById);
router.post('/', authenticateToken, checkRole('admin'), branchController.createBranch);
router.put('/:id', authenticateToken, checkRole('admin'), branchController.updateBranch);
router.delete('/:id', authenticateToken, checkRole('admin'), branchController.deleteBranch);

module.exports = router;