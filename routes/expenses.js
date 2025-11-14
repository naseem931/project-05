const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Get all expenses
router.get('/', (req, res) => {
  const sql = `SELECT e.id, e.amount, e.description, e.date, c.name as category_name
               FROM expenses e
               JOIN categories c ON e.category_id = c.id`;
  db.all(sql, [], (err, rows) => {
    if (err) {
      res.status(400).json({"error": err.message});
      return;
    }
    res.json({
      "message": "success",
      "data": rows
    });
  });
});

// Get a single expense by id
router.get('/:id', (req, res) => {
  const sql = `SELECT e.id, e.amount, e.description, e.date, c.name as category_name
               FROM expenses e
               JOIN categories c ON e.category_id = c.id
               WHERE e.id = ?`;
  db.get(sql, [req.params.id], (err, row) => {
    if (err) {
      res.status(400).json({"error": err.message});
      return;
    }
    res.json({
      "message": "success",
      "data": row
    });
  });
});

// Create a new expense
router.post('/', (req, res) => {
  const { amount, description, date, category_id } = req.body;
  db.run(`INSERT INTO expenses (amount, description, date, category_id) VALUES (?, ?, ?, ?)`, 
    [amount, description, date, category_id], 
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.status(201).json({
        "message": "success",
        "data": { id: this.lastID, amount, description, date, category_id }
      });
  });
});

// Update an expense
router.put('/:id', (req, res) => {
  const { amount, description, date, category_id } = req.body;
  db.run(
    `UPDATE expenses set amount = ?, description = ?, date = ?, category_id = ? WHERE id = ?`,
    [amount, description, date, category_id, req.params.id],
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.json({
        "message": "success",
        "data": { id: req.params.id, amount, description, date, category_id },
        "changes": this.changes
      });
    }
  );
});

// Delete an expense
router.delete('/:id', (req, res) => {
  db.run(
    `DELETE FROM expenses WHERE id = ?`,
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

module.exports = router;
