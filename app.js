const express = require('express');
const exphbs = require('express-handlebars');
const path = require('path');
const db = require('./db/database');

const app = express();

// Handlebars Middleware
app.engine('.hbs', exphbs.engine({ 
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials')
}));
app.set('view engine', '.hbs');
app.set('views', path.join(__dirname, 'views'));

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Set static folder
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/categories', require('./routes/categories'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/budgets', require('./routes/budgets'));

// Budgets routes
app.get('/api/budgets', (req, res) => {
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

app.post('/api/budgets', (req, res) => {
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

app.put('/api/budgets/:id', (req, res) => {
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

app.delete('/api/budgets/:id', (req, res) => {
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
app.get('/api/budgets/spent', (req, res) => {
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

// Expenses Route
app.get('/expenses', async (req, res) => {
  try {
    const expenses = await new Promise((resolve, reject) => {
      db.all(`SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
              FROM expenses e
              JOIN categories c ON e.category_id = c.id
              ORDER BY e.date DESC`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
    const categories = await new Promise((resolve, reject) => {
      db.all(`SELECT * FROM categories`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
    res.render('expenses', {
      title: 'Expense Tracker - Expenses',
      expenses,
      categories
    });
  } catch (err) {
    res.status(500).json({"error": err.message});
  }
});

// Categories Route
app.get('/categories', async (req, res) => {
  try {
    const categories = await new Promise((resolve, reject) => {
      db.all(`SELECT * FROM categories`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
    res.render('categories', {
      title: 'Expense Tracker - Categories',
      categories
    });
  } catch (err) {
    res.status(500).json({"error": err.message});
  }
});

// Budgets Route
app.get('/budgets', async (req, res) => {
  try {
    const categories = await new Promise((resolve, reject) => {
      db.all(`SELECT * FROM categories`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
    const budgets = await new Promise((resolve, reject) => {
      db.all(`SELECT b.id, b.amount, b.category_id, c.name as category_name
              FROM budgets b
              JOIN categories c ON b.category_id = c.id`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    const budgetOverview = await new Promise((resolve, reject) => {
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const sql = `
        SELECT b.id, b.amount, c.name as category_name, SUM(CASE WHEN STRFTIME('%Y-%m', e.date) = ? THEN e.amount ELSE 0 END) as total_spent
        FROM budgets b
        JOIN categories c ON b.category_id = c.id
        LEFT JOIN expenses e ON e.category_id = c.id
        GROUP BY b.id, b.amount, c.name
      `;
      db.all(sql, [currentMonth], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });
    
    const budgetsWithSpent = budgets.map(budget => {
      const spent = budgetOverview.find(bo => bo.id === budget.id)?.total_spent || 0;
      return { ...budget, total_spent: spent, remaining: budget.amount - spent };
    });

    res.render('budgets', {
      title: 'Expense Tracker - Budgets',
      categories,
      budgets: budgetsWithSpent
    });
  } catch (err) {
    res.status(500).json({"error": err.message});
  }
});

// Home Route
app.get('/', async (req, res) => {
  try {
    const recentExpenses = await new Promise((resolve, reject) => {
      db.all(`SELECT e.id, e.amount, e.description, e.date, c.name as category_name
              FROM expenses e
              JOIN categories c ON e.category_id = c.id
              ORDER BY e.date DESC LIMIT 5`, [], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    const budgetOverview = await new Promise((resolve, reject) => {
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const sql = `
        SELECT b.amount, c.name as category_name, SUM(CASE WHEN STRFTIME('%Y-%m', e.date) = ? THEN e.amount ELSE 0 END) as total_spent
        FROM budgets b
        JOIN categories c ON b.category_id = c.id
        LEFT JOIN expenses e ON e.category_id = c.id
        GROUP BY c.name, b.amount
      `;
      db.all(sql, [currentMonth], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    res.render('index', {
      title: 'Expense Tracker - Dashboard',
      recentExpenses,
      budgetOverview
    });
  } catch (err) {
    res.status(500).json({"error": err.message});
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
