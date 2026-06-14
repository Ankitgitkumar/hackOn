const express = require('express');
const router = express.Router();
const {
  logWellness,
  getWellnessHistory,
  getWellnessTrends,
  getSleepHistory,
  getSleepTrends,
  syncHealthConnectData,
  importHealthConnectData,
  getSupportedDevicesList,
  deleteWellness,
} = require('../controllers/wellnessController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', logWellness);
router.get('/history', getWellnessHistory);
router.get('/trends', getWellnessTrends);
router.get('/sleep/history', getSleepHistory);
router.get('/sleep/trends', getSleepTrends);
router.get('/health-connect/sync', syncHealthConnectData);
router.post('/health-connect/import', importHealthConnectData);
router.get('/health-connect/devices', getSupportedDevicesList);
router.delete('/:id', deleteWellness);

module.exports = router;
