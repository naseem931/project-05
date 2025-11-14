const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Get all budgets
router.get('/', (req, res) => {
  db.all(`SELECT b.id, b.amount, c.name as category_name, c.id as category_id
          FROM budgets b
          JOIN categories c ON b.category_id = c.id`, [], (err, rows) => {
    if (err) {
      res.status(400).json({"error": err.message});
      return;
    }
    res.json({"message": "success", "data": rows});
  });
});

// Create a new budget
router.post('/', (req, res) => {
  const { category_id, amount } = req.body;
  db.run(`INSERT INTO budgets (category_id, amount) VALUES (?, ?)`, 
    [category_id, amount], 
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.status(201).json({
        "message": "success",
        "data": { id: this.lastID, category_id, amount }
      });
  });
});

// Update a budget
router.put('/:id', (req, res) => {
  const { category_id, amount } = req.body;
  db.run(
    `UPDATE budgets set category_id = ?, amount = ? WHERE id = ?`,
    [category_id, amount, req.params.id],
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.json({
        "message": "success",
        "data": { id: req.params.id, category_id, amount },
        "changes": this.changes
      });
    }
  );
});

// Delete a budget
router.delete('/:id', (req, res) => {
  db.run(
    `DELETE FROM budgets WHERE id = ?`,
    req.params.id,
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.json({
        "message": "deleted",
        "changes": this.changes
      });
    }
  );
});

// Get total spent per category for current month
router.get('/spent', (req, res) => {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const sql = `
    SELECT c.name as category_name, SUM(e.amount) as total_spent
    FROM expenses e
    JOIN categories c ON e.category_id = c.id
    WHERE STRFTIME('%Y-%m', e.date) = ?
    GROUP BY c.name
  `;
  db.all(sql, [currentMonth], (err, rows) => {
    if (err) {
      res.status(400).json({"error": err.message});
      return;
    }
    res.json({"message": "success", "data": rows});
  });
});

module.exports = router;
