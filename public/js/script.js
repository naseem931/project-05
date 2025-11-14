document.addEventListener('DOMContentLoaded', () => {
  const addCategoryForm = document.getElementById('add-category-form');
  const editCategoryForm = document.getElementById('edit-category-form');
  const addExpenseForm = document.getElementById('add-expense-form');
  const editExpenseForm = document.getElementById('edit-expense-form');
  const addBudgetForm = document.getElementById('add-budget-form');
  const editBudgetForm = document.getElementById('edit-budget-form');

  // Helper to fetch data
  async function fetchData(url) {
    const response = await fetch(url);
    return response.json();
  }

  // Helper to render categories in tables and select dropdowns
  function renderCategories(categories) {
    const categoriesTableBody = document.getElementById('categories-table-body');
    if (categoriesTableBody) {
      categoriesTableBody.innerHTML = '';
      if (categories && categories.length > 0) {
        categories.forEach(category => {
          const row = `
            <tr>
              <td>${category.id}</td>
              <td>${category.name}</td>
              <td>
                <button class="btn btn-warning btn-sm edit-category" data-id="${category.id}" data-name="${category.name}">Edit</button>
                <button class="btn btn-danger btn-sm delete-category" data-id="${category.id}">Delete</button>
              </td>
            </tr>
          `;
          categoriesTableBody.insertAdjacentHTML('beforeend', row);
        });
      } else {
        categoriesTableBody.innerHTML = '<tr><td colspan="3">No categories found.</td></tr>';
      }
    }

    // Populate category dropdowns
    const expenseCategorySelect = document.getElementById('expenseCategory');
    const editExpenseCategorySelect = document.getElementById('editExpenseCategory');
    const budgetCategorySelect = document.getElementById('budgetCategory');
    const editBudgetCategorySelect = document.getElementById('editBudgetCategory');

    [expenseCategorySelect, editExpenseCategorySelect, budgetCategorySelect, editBudgetCategorySelect].forEach(select => {
      if (select) {
        select.innerHTML = '<option value="">Select a category</option>';
        if (categories && categories.length > 0) {
          categories.forEach(category => {
            const option = `<option value="${category.id}">${category.name}</option>`;
            select.insertAdjacentHTML('beforeend', option);
          });
        }
      }
    });
  }

  // Helper to render expenses
  function renderExpenses(expenses, categories) {
    const expensesTableBody = document.getElementById('expenses-table-body');
    if (expensesTableBody) {
      expensesTableBody.innerHTML = '';
      if (expenses && expenses.length > 0) {
        expenses.forEach(expense => {
          const category = categories.find(cat => cat.id === expense.category_id);
          const categoryName = category ? category.name : 'N/A';
          const row = `
            <tr>
              <td>${expense.amount}</td>
              <td>${expense.description || ''}</td>
              <td>${expense.date}</td>
              <td>${categoryName}</td>
              <td>
                <button class="btn btn-warning btn-sm edit-expense" data-id="${expense.id}" data-amount="${expense.amount}" data-description="${expense.description || ''}" data-date="${expense.date}" data-category-id="${expense.category_id}">Edit</button>
                <button class="btn btn-danger btn-sm delete-expense" data-id="${expense.id}">Delete</button>
              </td>
            </tr>
          `;
          expensesTableBody.insertAdjacentHTML('beforeend', row);
        });
      } else {
        expensesTableBody.innerHTML = '<tr><td colspan="5">No expenses found.</td></tr>';
      }
    }
  }

  // Helper to render budgets
  function renderBudgets(budgets, categories) {
    const budgetsTableBody = document.getElementById('budgets-table-body');
    if (budgetsTableBody) {
      budgetsTableBody.innerHTML = '';
      if (budgets && budgets.length > 0) {
        budgets.forEach(budget => {
          const category = categories.find(cat => cat.id === budget.category_id);
          const categoryName = category ? category.name : 'N/A';
          const row = `
            <tr>
              <td>${categoryName}</td>
              <td>${budget.amount}</td>
              <td>${budget.total_spent || 0}</td>
              <td>${budget.remaining || budget.amount}</td>
              <td>
                <button class="btn btn-warning btn-sm edit-budget" data-id="${budget.id}" data-category-id="${budget.category_id}" data-amount="${budget.amount}">Edit</button>
                <button class="btn btn-danger btn-sm delete-budget" data-id="${budget.id}">Delete</button>
              </td>
            </tr>
          `;
          budgetsTableBody.insertAdjacentHTML('beforeend', row);
        });
      } else {
        budgetsTableBody.innerHTML = '<tr><td colspan="5">No budgets set.</td></tr>';
      }
    }
  }

  // Load initial data for pages
  if (window.location.pathname === '/categories') {
    fetchData('/api/categories').then(data => renderCategories(data.data));
  } else if (window.location.pathname === '/expenses') {
    Promise.all([fetchData('/api/expenses'), fetchData('/api/categories')])
      .then(([expensesData, categoriesData]) => {
        renderExpenses(expensesData.data, categoriesData.data);
        renderCategories(categoriesData.data); // Also render for expense form dropdowns
      });
  } else if (window.location.pathname === '/budgets') {
    Promise.all([fetchData('/api/budgets'), fetchData('/api/categories'), fetchData('/api/budgets/spent')])
      .then(([budgetsData, categoriesData, spentData]) => {
        const budgetsWithSpent = budgetsData.data.map(budget => {
          const spent = spentData.data.find(s => s.category_name === budget.category_name)?.total_spent || 0;
          return { ...budget, total_spent: spent, remaining: budget.amount - spent };
        });
        renderBudgets(budgetsWithSpent, categoriesData.data);
        renderCategories(categoriesData.data); // Also render for budget form dropdowns
      });
  }

  // Add Category
  if (addCategoryForm) {
    addCategoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('categoryName').value;
      await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      bootstrap.Modal.getInstance(document.getElementById('addCategoryModal')).hide();
      fetchData('/api/categories').then(data => renderCategories(data.data));
      addCategoryForm.reset();
    });
  }

  // Edit Category
  document.body.addEventListener('click', (e) => {
    if (e.target.classList.contains('edit-category')) {
      const id = e.target.dataset.id;
      const name = e.target.dataset.name;
      document.getElementById('editCategoryId').value = id;
      document.getElementById('editCategoryName').value = name;
      const editCategoryModal = new bootstrap.Modal(document.getElementById('editCategoryModal'));
      editCategoryModal.show();
    }
  });

  if (editCategoryForm) {
    editCategoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('editCategoryId').value;
      const name = document.getElementById('editCategoryName').value;
      await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      bootstrap.Modal.getInstance(document.getElementById('editCategoryModal')).hide();
      fetchData('/api/categories').then(data => renderCategories(data.data));
    });
  }

  // Delete Category
  document.body.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-category')) {
      const id = e.target.dataset.id;
      if (confirm('Are you sure you want to delete this category?')) {
        await fetch(`/api/categories/${id}`, {
          method: 'DELETE'
        });
        fetchData('/api/categories').then(data => renderCategories(data.data));
      }
    }
  });

  // Add Expense
  if (addExpenseForm) {
    addExpenseForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const amount = parseFloat(document.getElementById('expenseAmount').value);
      const description = document.getElementById('expenseDescription').value;
      const date = document.getElementById('expenseDate').value;
      const category_id = parseInt(document.getElementById('expenseCategory').value);
      await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, description, date, category_id })
      });
      bootstrap.Modal.getInstance(document.getElementById('addExpenseModal')).hide();
      Promise.all([fetchData('/api/expenses'), fetchData('/api/categories')])
        .then(([expensesData, categoriesData]) => renderExpenses(expensesData.data, categoriesData.data));
      addExpenseForm.reset();
    });
  }

  // Edit Expense
  document.body.addEventListener('click', (e) => {
    if (e.target.classList.contains('edit-expense')) {
      const id = e.target.dataset.id;
      const amount = e.target.dataset.amount;
      const description = e.target.dataset.description;
      const date = e.target.dataset.date;
      const categoryId = e.target.dataset.categoryId;

      document.getElementById('editExpenseId').value = id;
      document.getElementById('editExpenseAmount').value = amount;
      document.getElementById('editExpenseDescription').value = description;
      document.getElementById('editExpenseDate').value = date;
      document.getElementById('editExpenseCategory').value = categoryId;

      const editExpenseModal = new bootstrap.Modal(document.getElementById('editExpenseModal'));
      editExpenseModal.show();
    }
  });

  if (editExpenseForm) {
    editExpenseForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('editExpenseId').value;
      const amount = parseFloat(document.getElementById('editExpenseAmount').value);
      const description = document.getElementById('editExpenseDescription').value;
      const date = document.getElementById('editExpenseDate').value;
      const category_id = parseInt(document.getElementById('editExpenseCategory').value);

      await fetch(`/api/expenses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, description, date, category_id })
      });
      bootstrap.Modal.getInstance(document.getElementById('editExpenseModal')).hide();
      Promise.all([fetchData('/api/expenses'), fetchData('/api/categories')])
        .then(([expensesData, categoriesData]) => renderExpenses(expensesData.data, categoriesData.data));
    });
  }

  // Delete Expense
  document.body.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-expense')) {
      const id = e.target.dataset.id;
      if (confirm('Are you sure you want to delete this expense?')) {
        await fetch(`/api/expenses/${id}`, {
          method: 'DELETE'
        });
        Promise.all([fetchData('/api/expenses'), fetchData('/api/categories')])
          .then(([expensesData, categoriesData]) => renderExpenses(expensesData.data, categoriesData.data));
      }
    }
  });

  // Add Budget
  if (addBudgetForm) {
    addBudgetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const category_id = parseInt(document.getElementById('budgetCategory').value);
      const amount = parseFloat(document.getElementById('budgetAmount').value);
      await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category_id, amount })
      });
      bootstrap.Modal.getInstance(document.getElementById('addBudgetModal')).hide();
      Promise.all([fetchData('/api/budgets'), fetchData('/api/categories'), fetchData('/api/budgets/spent')])
        .then(([budgetsData, categoriesData, spentData]) => {
          const budgetsWithSpent = budgetsData.data.map(budget => {
            const spent = spentData.data.find(s => s.category_name === budget.category_name)?.total_spent || 0;
            return { ...budget, total_spent: spent, remaining: budget.amount - spent };
          });
          renderBudgets(budgetsWithSpent, categoriesData.data);
        });
      addBudgetForm.reset();
    });
  }

  // Edit Budget
  document.body.addEventListener('click', (e) => {
    if (e.target.classList.contains('edit-budget')) {
      const id = e.target.dataset.id;
      const categoryId = e.target.dataset.categoryId;
      const amount = e.target.dataset.amount;

      document.getElementById('editBudgetId').value = id;
      document.getElementById('editBudgetCategory').value = categoryId;
      document.getElementById('editBudgetAmount').value = amount;

      const editBudgetModal = new bootstrap.Modal(document.getElementById('editBudgetModal'));
      editBudgetModal.show();
    }
  });

  if (editBudgetForm) {
    editBudgetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('editBudgetId').value;
      const category_id = parseInt(document.getElementById('editBudgetCategory').value);
      const amount = parseFloat(document.getElementById('editBudgetAmount').value);

      await fetch(`/api/budgets/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category_id, amount })
      });
      bootstrap.Modal.getInstance(document.getElementById('editBudgetModal')).hide();
      Promise.all([fetchData('/api/budgets'), fetchData('/api/categories'), fetchData('/api/budgets/spent')])
        .then(([budgetsData, categoriesData, spentData]) => {
          const budgetsWithSpent = budgetsData.data.map(budget => {
            const spent = spentData.data.find(s => s.category_name === budget.category_name)?.total_spent || 0;
            return { ...budget, total_spent: spent, remaining: budget.amount - spent };
          });
          renderBudgets(budgetsWithSpent, categoriesData.data);
        });
    });
  }

  // Delete Budget
  document.body.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-budget')) {
      const id = e.target.dataset.id;
      if (confirm('Are you sure you want to delete this budget?')) {
        await fetch(`/api/budgets/${id}`, {
          method: 'DELETE'
        });
        Promise.all([fetchData('/api/budgets'), fetchData('/api/categories'), fetchData('/api/budgets/spent')])
          .then(([budgetsData, categoriesData, spentData]) => {
            const budgetsWithSpent = budgetsData.data.map(budget => {
              const spent = spentData.data.find(s => s.category_name === budget.category_name)?.total_spent || 0;
              return { ...budget, total_spent: spent, remaining: budget.amount - spent };
            });
            renderBudgets(budgetsWithSpent, categoriesData.data);
          });
      }
    }
  });
});
