const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/auth');
const checkRole = require('../middleware/checkRole')

router.post('/', authenticateToken, checkRole('admin','manger'),authController.addUser);
router.get('/', authenticateToken,checkRole('admin','manager'), authController.getAllUser);
router.post('/login', authController.login);
router.get('/me',authenticateToken, authController.getMe);
router.post('/change-password',authenticateToken, authController.changePassword);
router.post('/logout',authenticateToken, authController.logout);
router.get('/:id',authenticateToken, checkRole('admin', 'manager', authController.getUserById));
router.put('/:id', authenticateToken, checkRole('admin', 'manager'), authController.updateUser);
router.delete('/:id', authenticateToken, checkRole('admin', 'manager'), authController.deleteUser);

module.exports = router;