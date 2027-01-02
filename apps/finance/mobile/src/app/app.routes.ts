import { Routes } from '@angular/router';

const transactionForm = () =>
  import('./transactions/transaction-form.page').then((m) => m.TransactionFormPage);
const accountForm = () => import('./accounts/account-form.page').then((m) => m.AccountFormPage);
const categoryForm = () =>
  import('./categories/category-form.page').then((m) => m.CategoryFormPage);
const budgetForm = () => import('./budgets/budget-form.page').then((m) => m.BudgetFormPage);
const payPeriodForm = () =>
  import('./pay-periods/pay-period-form.page').then((m) => m.PayPeriodFormPage);
const paymentForm = () => import('./payments/payment-form.page').then((m) => m.PaymentFormPage);

/** Pages of the app. Each one is loaded on its own. */
export const routes: Routes = [
  { path: '', redirectTo: 'tabs/transactions', pathMatch: 'full' },
  {
    path: 'tabs',
    loadComponent: () => import('./tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'transactions',
        loadComponent: () =>
          import('./transactions/transactions.page').then((m) => m.TransactionsPage),
      },
      {
        path: 'summary',
        loadComponent: () => import('./summary/summary.page').then((m) => m.SummaryPage),
      },
      {
        path: 'budgets',
        loadComponent: () => import('./budgets/budgets.page').then((m) => m.BudgetsPage),
      },
      {
        path: 'accounts',
        loadComponent: () => import('./accounts/accounts.page').then((m) => m.AccountsPage),
      },
      { path: 'more', loadComponent: () => import('./more/more.page').then((m) => m.MorePage) },
    ],
  },
  { path: 'transactions/new', loadComponent: transactionForm },
  { path: 'transactions/:id', loadComponent: transactionForm },
  { path: 'accounts/new', loadComponent: accountForm },
  { path: 'accounts/:id', loadComponent: accountForm },
  {
    path: 'accounts/:id/adjust',
    loadComponent: () => import('./accounts/adjust-balance.page').then((m) => m.AdjustBalancePage),
  },
  { path: 'budgets/new', loadComponent: budgetForm },
  { path: 'budgets/:id', loadComponent: budgetForm },
  { path: 'pay-periods/new', loadComponent: payPeriodForm },
  { path: 'pay-periods/:id/edit', loadComponent: payPeriodForm },
  {
    path: 'pay-periods/:id/:start',
    loadComponent: () => import('./pay-periods/pay-period.page').then((m) => m.PayPeriodPage),
  },
  {
    path: 'payments',
    loadComponent: () => import('./payments/payments.page').then((m) => m.PaymentsPage),
  },
  { path: 'payments/new', loadComponent: paymentForm },
  { path: 'payments/:id', loadComponent: paymentForm },
  {
    path: 'categories',
    loadComponent: () => import('./categories/categories.page').then((m) => m.CategoriesPage),
  },
  { path: 'categories/new', loadComponent: categoryForm },
  { path: 'categories/:id', loadComponent: categoryForm },
  {
    path: 'expense-reminder',
    loadComponent: () =>
      import('./expense-reminder/expense-reminder.page').then((m) => m.ExpenseReminderPage),
  },
  {
    path: 'backup',
    loadComponent: () => import('./backup/backup.page').then((m) => m.BackupPage),
  },
  {
    path: 'recurring',
    loadComponent: () => import('./recurring/recurring.page').then((m) => m.RecurringPage),
  },
  { path: 'recurring/:recurringId', loadComponent: transactionForm },
];
