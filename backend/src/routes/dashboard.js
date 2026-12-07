import { Router } from 'express';
import db from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validMoney } from '../utils/validators.js';

const router = Router();
router.use(requireAuth);

function monthRange(month) {
  const selected = /^\d{4}-\d{2}$/.test(month || '') ? month : new Date().toISOString().slice(0, 7);
  const [year, monthNumber] = selected.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
  return { selected, start: `${selected}-01`, endExclusive: nextMonth };
}

router.get('/summary', async (req, res, next) => {
  try {
    const { selected, start, endExclusive } = monthRange(req.query.month);
    const [rows] = await db.execute(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expenses,
         COUNT(*) AS transaction_count
       FROM transactions
       WHERE user_id = ? AND transaction_date >= ? AND transaction_date < ?`,
      [req.user.id, start, endExclusive]
    );
    const [users] = await db.execute('SELECT monthly_budget FROM users WHERE id = ?', [req.user.id]);
    const income = Number(rows[0].income);
    const expenses = Number(rows[0].expenses);
    const budget = Number(users[0]?.monthly_budget || 0);
    res.json({
      month: selected, income, expenses, balance: income - expenses,
      budget, remainingBudget: budget - expenses,
      transactionCount: Number(rows[0].transaction_count)
    });
  } catch (error) { next(error); }
});

router.put('/budget', async (req, res, next) => {
  try {
    const budget = Number(req.body.monthly_budget);
    if (!Number.isFinite(budget) || budget < 0 || budget > 999999999999) {
      return res.status(400).json({ message: 'Enter a valid budget amount (zero or higher).' });
    }
    await db.execute('UPDATE users SET monthly_budget = ? WHERE id = ?', [budget, req.user.id]);
    res.json({ message: 'Monthly budget saved.', monthly_budget: budget });
  } catch (error) { next(error); }
});

router.get('/categories', async (req, res, next) => {
  try {
    const { start, endExclusive } = monthRange(req.query.month);
    const [rows] = await db.execute(
      `SELECT category, SUM(amount) AS total
       FROM transactions
       WHERE user_id=? AND type='expense' AND transaction_date >= ? AND transaction_date < ?
       GROUP BY category ORDER BY total DESC`,
      [req.user.id, start, endExclusive]
    );
    res.json({ categories: rows });
  } catch (error) { next(error); }
});

export default router;
