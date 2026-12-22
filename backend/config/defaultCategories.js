const DEFAULT_CATEGORIES = [
  // Income categories
  { name: 'Salary', type: 'income', icon: 'Briefcase', color: '#10B981', description: 'Monthly paycheck and regular earnings' },
  { name: 'Freelance', type: 'income', icon: 'Laptop', color: '#06B6D4', description: 'Consulting, contract, and gig income' },
  { name: 'Investments', type: 'income', icon: 'TrendingUp', color: '#6366F1', description: 'Dividends, interest, and capital gains' },
  { name: 'Bonus', type: 'income', icon: 'Award', color: '#8B5CF6', description: 'Performance bonuses and incentives' },
  { name: 'Gift', type: 'income', icon: 'Gift', color: '#EC4899', description: 'Cash gifts and reimbursements' },
  { name: 'Other Income', type: 'income', icon: 'Wallet', color: '#14B8A6', description: 'Miscellaneous income sources' },

  // Expense categories
  { name: 'Housing', type: 'expense', icon: 'Home', color: '#7C3AED', description: 'Rent, mortgage, and home maintenance' },
  { name: 'Groceries', type: 'expense', icon: 'ShoppingCart', color: '#10B981', description: 'Supermarket and daily essentials' },
  { name: 'Dining', type: 'expense', icon: 'Utensils', color: '#F97316', description: 'Restaurants, cafes, and takeout' },
  { name: 'Transport', type: 'expense', icon: 'Car', color: '#3B82F6', description: 'Fuel, transit, rideshare, and parking' },
  { name: 'Utilities', type: 'expense', icon: 'Zap', color: '#EAB308', description: 'Electricity, water, internet, and mobile' },
  { name: 'Entertainment', type: 'expense', icon: 'Film', color: '#EC4899', description: 'Streaming, movies, concerts, and hobbies' },
  { name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#A855F7', description: 'Clothing, electronics, and personal items' },
  { name: 'Healthcare', type: 'expense', icon: 'HeartPulse', color: '#EF4444', description: 'Medical bills, pharmacy, and insurance' },
  { name: 'Education', type: 'expense', icon: 'GraduationCap', color: '#0EA5E9', description: 'Courses, books, and tuition fees' },
  { name: 'Subscriptions', type: 'expense', icon: 'Repeat', color: '#6366F1', description: 'Software, memberships, and recurring apps' },
  { name: 'Travel', type: 'expense', icon: 'Plane', color: '#14B8A6', description: 'Flights, hotels, and vacations' },
  { name: 'Savings Transfer', type: 'expense', icon: 'PiggyBank', color: '#22C55E', description: 'Contributions moved to savings goals' },
  { name: 'Other Expense', type: 'expense', icon: 'MoreHorizontal', color: '#64748B', description: 'Uncategorized expenses' },
];

module.exports = DEFAULT_CATEGORIES;
