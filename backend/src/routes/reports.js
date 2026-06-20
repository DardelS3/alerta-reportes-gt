const express = require('express');
const controller = require('../controllers/reports');

const router = express.Router();

router.post('/', controller.createReport);
router.get('/nearby', controller.getNearbyReports);
router.get('/:id', controller.getReportById);
router.post('/:id/validate', controller.validateReport);

module.exports = router;
