const express = require('express');
const router = express.Router();
const {
  chat,
  analyzeScreenshotRoute,
  analyzeVoice,
  getInsights,
  generateInsightsManual,
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(protect);

router.post('/chat', chat);
router.post('/analyze-screenshot', upload.single('screenshot'), analyzeScreenshotRoute);
router.post('/analyze-voice', analyzeVoice);
router.get('/insights', getInsights);
router.post('/generate-insights', generateInsightsManual);

module.exports = router;
