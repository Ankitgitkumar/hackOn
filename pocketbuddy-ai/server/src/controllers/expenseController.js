const Expense = require('../models/Expense');
const User = require('../models/User');
const { runAgentWorkflow } = require('../services/agentService');

// @desc  Get all expenses
// @route GET /api/expenses
const getExpenses = async (req, res) => {
  try {
    const { month, year, category, limit = 50, page = 1 } = req.query;

    const filter = { userId: req.user._id };

    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      filter.date = { $gte: start, $lte: end };
    } else if (year) {
      filter.date = {
        $gte: new Date(year, 0, 1),
        $lte: new Date(year, 11, 31),
      };
    }

    if (category) filter.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const expenses = await Expense.find(filter)
      .sort({ date: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Expense.countDocuments(filter);

    res.json({
      success: true,
      expenses,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Add expense
// @route POST /api/expenses
const addExpense = async (req, res) => {
  try {
    const { amount, category, merchant, description, date, source } = req.body;

    if (!amount || !category) {
      return res.status(400).json({ success: false, message: 'Amount and category are required' });
    }

    const expense = await Expense.create({
      userId: req.user._id,
      amount,
      category,
      merchant: merchant || '',
      description: description || '',
      date: date || new Date(),
      source: source || 'manual',
    });

    // Trigger agentic workflow asynchronously (don't await — non-blocking)
    runAgentWorkflow(req.user._id, 'expense_added').catch((err) =>
      console.error('Agent workflow failed:', err.message)
    );

    res.status(201).json({ success: true, expense });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Update expense
// @route PUT /api/expenses/:id
const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const { amount, category, merchant, description, date } = req.body;
    if (amount !== undefined) expense.amount = amount;
    if (category) expense.category = category;
    if (merchant !== undefined) expense.merchant = merchant;
    if (description !== undefined) expense.description = description;
    if (date) expense.date = date;

    await expense.save();
    res.json({ success: true, expense });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Delete expense
// @route DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Monthly analytics
// @route GET /api/expenses/analytics/monthly
const getMonthlyAnalytics = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const data = await Expense.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: { month: { $month: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Fill missing months with 0
    const monthly = Array.from({ length: 12 }, (_, i) => {
      const found = data.find((d) => d._id.month === i + 1);
      return {
        month: i + 1,
        monthName: new Date(year, i, 1).toLocaleString('default', { month: 'short' }),
        total: found ? found.total : 0,
        count: found ? found.count : 0,
      };
    });

    res.json({ success: true, monthly });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Category breakdown
// @route GET /api/expenses/analytics/breakdown
const getCategoryBreakdown = async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const m = parseInt(month) || now.getMonth() + 1;
    const y = parseInt(year) || now.getFullYear();

    const data = await Expense.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: {
            $gte: new Date(y, m - 1, 1),
            $lte: new Date(y, m, 0),
          },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const breakdown = data.map((d) => ({
      category: d._id,
      total: d.total,
      count: d.count,
    }));

    res.json({ success: true, breakdown });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Budget summary (current month)
// @route GET /api/expenses/summary
const getCurrentMonthSummary = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const expenses = await Expense.find({
      userId: req.user._id,
      date: { $gte: startOfMonth, $lte: endOfMonth },
    });

    const user = await User.findById(req.user._id);
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlyBudget = user.monthlyBudget || 0;
    const remaining = Math.max(0, monthlyBudget - totalSpent);
    const daysInMonth = endOfMonth.getDate();
    const dayOfMonth = now.getDate();
    const daysRemaining = daysInMonth - dayOfMonth;
    const dailyAllowance = daysRemaining > 0 ? Math.round(remaining / daysRemaining) : 0;
    const budgetUtilization = monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;

    res.json({
      success: true,
      summary: {
        totalSpent,
        monthlyBudget,
        remaining,
        budgetUtilization,
        daysRemaining,
        dailyAllowance,
        expenseCount: expenses.length,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  getMonthlyAnalytics,
  getCategoryBreakdown,
  getCurrentMonthSummary,
};
