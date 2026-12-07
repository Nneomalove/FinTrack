import { Router } from 'express';
import db from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validMoney } from '../utils/validators.js';

const router = Router();
router.use(requireAuth);

function validateTransaction(body) {
  const title = String(body.title || '').trim();
  const category = String(body.category || '').trim();
  const type = body.type;
  const date = String(body.transaction_date || '');
  const notes = String(body.notes || '').trim();

  if (!title || title.length > 120) return { error: 'Title is required (maximum 120 characters).' };
  if (!validMoney(body.amount)) return { error: 'Amount must be greater than zero.' };
  if (!['income', 'expense'].includes(type)) return { error: 'Choose income or expense.' };
  if (!category || category.length > 60) return { error: 'Choose a valid category.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return { error: 'Enter a valid transaction date.' };
  }
  if (notes.length > 500) return { error: 'Notes cannot exceed 500 characters.' };
  return { value: { title, amount: Number(body.amount), type, category, transaction_date: date, notes: notes || null } };
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, title, amount, type, category,
              DATE_FORMAT(transaction_date, '%Y-%m-%d') AS transaction_date, notes
       FROM transactions WHERE user_id = ? ORDER BY transaction_date DESC, id DESC`,
      [req.user.id]
    );
    res.json({ transactions: rows });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const checked = validateTransaction(req.body);
    if (checked.error) return res.status(400).json({ message: checked.error });
    const t = checked.value;
    const [result] = await db.execute(
      `INSERT INTO transactions (user_id, title, amount, type, category, transaction_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, t.title, t.amount, t.type, t.category, t.transaction_date, t.notes]
    );
    res.status(201).json({ id: result.insertId, message: 'Transaction added.' });
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const checked = validateTransaction(req.body);
    if (checked.error) return res.status(400).json({ message: checked.error });
    const t = checked.value;
    const [result] = await db.execute(
      `UPDATE transactions SET title=?, amount=?, type=?, category=?, transaction_date=?, notes=?
       WHERE id=? AND user_id=?`,
      [t.title, t.amount, t.type, t.category, t.transaction_date, t.notes, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Transaction not found.' });
    res.json({ message: 'Transaction updated.' });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await db.execute(
      'DELETE FROM transactions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Transaction not found.' });
    res.json({ message: 'Transaction deleted.' });
  } catch (error) { next(error); }
});

export default router;
