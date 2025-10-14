const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole')

router.get('/', categoryController.getAllCategories)
router.post('/', authenticateToken, checkRole('admin','manager'), categoryController.createCategory)
router.get('/:id',authenticateToken, checkRole, categoryController.getCategoryById)
router.put('/:id',authenticateToken, checkRole('admin','manager'), categoryController.updateCategory)
router.delete('/:id',authenticateToken, checkRole('admin','manager'), categoryController.deleteCategory);

module.exports = router;