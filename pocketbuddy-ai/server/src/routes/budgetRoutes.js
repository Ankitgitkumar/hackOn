const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Expense = require('../models/Expense');

// @desc Get budget summary
// @route GET /api/budget
router.get('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const expenses = await Expense.find({
      userId: req.user._id,
      date: { $gte: startOfMonth, $lte: endOfMonth },
    });

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlyBudget = user.monthlyBudget || 0;
    const remaining = Math.max(0, monthlyBudget - totalSpent);
    const daysRemaining = endOfMonth.getDate() - now.getDate();
    const dailyAllowance = daysRemaining > 0 ? Math.round(remaining / daysRemaining) : 0;
    const budgetUtilization = monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;

    res.json({
      success: true,
      budget: {
        monthlyBudget,
        totalSpent,
        remaining,
        budgetUtilization,
        daysRemaining,
        dailyAllowance,
        isOverBudget: totalSpent > monthlyBudget,
        warningLevel:
          budgetUtilization >= 90
            ? 'critical'
            : budgetUtilization >= 75
            ? 'high'
            : budgetUtilization >= 50
            ? 'medium'
            : 'low',
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @desc Set monthly budget
// @route POST /api/budget
router.post('/', protect, async (req, res) => {
  try {
    const { monthlyBudget } = req.body;

    if (!monthlyBudget || monthlyBudget <= 0) {
      return res.status(400).json({ success: false, message: 'Valid budget amount required' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { monthlyBudget },
      { new: true }
    );

    res.json({ success: true, monthlyBudget: user.monthlyBudget });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
