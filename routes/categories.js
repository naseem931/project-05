const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Get all categories
router.get('/', (req, res) => {
  db.all('SELECT * FROM categories', [], (err, rows) => {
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

// Get a single category by id
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM categories WHERE id = ?', [req.params.id], (err, row) => {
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

// Create a new category
router.post('/', (req, res) => {
  const { name } = req.body;
  db.run(`INSERT INTO categories (name) VALUES (?)`, [name], function(err) {
    if (err) {
      res.status(400).json({"error": err.message});
      return;
    }
    res.status(201).json({
      "message": "success",
      "data": { id: this.lastID, name }
    });
  });
});

// Update a category
router.put('/:id', (req, res) => {
  const { name } = req.body;
  db.run(
    `UPDATE categories set name = ? WHERE id = ?`,
    [name, req.params.id],
    function(err) {
      if (err) {
        res.status(400).json({"error": err.message});
        return;
      }
      res.json({
        "message": "success",
        "data": { id: req.params.id, name },
        "changes": this.changes
      });
    }
  );
});

// Delete a category
router.delete('/:id', (req, res) => {
  db.run(
    `DELETE FROM categories WHERE id = ?`,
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
