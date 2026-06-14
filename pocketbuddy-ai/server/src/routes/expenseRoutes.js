const express = require('express');
const router = express.Router();
const {
  getExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  getMonthlyAnalytics,
  getCategoryBreakdown,
  getCurrentMonthSummary,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getExpenses);
router.post('/', addExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);
router.get('/analytics/monthly', getMonthlyAnalytics);
router.get('/analytics/breakdown', getCategoryBreakdown);
router.get('/summary', getCurrentMonthSummary);

module.exports = router;
