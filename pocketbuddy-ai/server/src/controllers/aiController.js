const AIInsight = require('../models/AIInsight');
const Expense = require('../models/Expense');
const { chatWithAI, analyzeScreenshot, analyzeVoiceText } = require('../services/geminiService');
const { runAgentWorkflow } = require('../services/agentService');
const upload = require('../middleware/uploadMiddleware');

// @desc  AI Chat
// @route POST /api/ai/chat
const chat = async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    // Build user context from DB
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const expenses = await Expense.find({
      userId: req.user._id,
      date: { $gte: startOfMonth },
    });
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

    // Get latest insight for burnout context
    const latestInsight = await AIInsight.findOne({ userId: req.user._id }).sort({ generatedAt: -1 });

    const userContext = {
      name: req.user.name,
      monthlyBudget: req.user.monthlyBudget,
      totalSpent,
      riskLevel: latestInsight?.riskLevel || 'Unknown',
    };

    const response = await chatWithAI(message, conversationHistory, userContext);

    res.json({ success: true, response });
  } catch (err) {
    console.error('AI chat error:', err.message);
    res.status(500).json({ success: false, message: 'AI service temporarily unavailable. Please try again.' });
  }
};

// @desc  Analyze UPI screenshot
// @route POST /api/ai/analyze-screenshot
const analyzeScreenshotRoute = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image' });
    }

    if (!req.file.buffer?.length) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded image is empty. Please select the file again.',
      });
    }

    const result = await analyzeScreenshot(req.file.buffer, req.file.mimetype);

    res.json({ success: true, extracted: result });
  } catch (err) {
    console.error('Screenshot analysis error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Parse voice transcript
// @route POST /api/ai/analyze-voice
const analyzeVoice = async (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript) {
      return res.status(400).json({ success: false, message: 'Transcript is required' });
    }

    const result = await analyzeVoiceText(transcript);

    res.json({ success: true, extracted: result });
  } catch (err) {
    console.error('Voice analysis error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get latest AI insights
// @route GET /api/ai/insights
const getInsights = async (req, res) => {
  try {
    const { limit = 5 } = req.query;

    const insights = await AIInsight.find({ userId: req.user._id })
      .sort({ generatedAt: -1 })
      .limit(parseInt(limit));

    res.json({ success: true, insights });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Manually trigger agentic analysis
// @route POST /api/ai/generate-insights
const generateInsightsManual = async (req, res) => {
  try {
    const result = await runAgentWorkflow(req.user._id, 'manual');
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Generate insights error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { chat, analyzeScreenshotRoute, analyzeVoice, getInsights, generateInsightsManual };
