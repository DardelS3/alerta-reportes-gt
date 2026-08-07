const express = require('express');
const controller = require('../controllers/reports');
const { reportsCreateLimiter, validateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post('/', reportsCreateLimiter(), controller.createReport);
router.get('/nearby', controller.getNearbyReports);
router.get('/:id', controller.getReportById);
router.post('/:id/validate', validateLimiter(), controller.validateReport);

module.exports = router;
