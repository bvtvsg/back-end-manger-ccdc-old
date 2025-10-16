const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const componentHistoryController = require('../controllers/componentHistoryController');

router.get('/:subToolId', authenticateToken, componentHistoryController.getHistoryBySubTool);

module.exports = router;
