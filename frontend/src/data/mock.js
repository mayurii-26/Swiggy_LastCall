// ============================================================
// MOCK DATA — rich fixtures that stand in for Swiggy MCP
// Every dish and restaurant has a real Unsplash photo URL so
// the UI looks fully live even without an OAuth token.
// ============================================================

export const MOCK_DISHES = [
  {
    id: 'd1', restaurant: 'Punjabi Dhaba', name: 'Dal Makhani + Rice',
    price: 89, rating: 4.3, eta: '25–30 min', veg: true, cuisine: 'North Indian',
    emoji: '🍛',
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd2', restaurant: 'Mumbai Bites', name: 'Vada Pav (2 pcs)',
    price: 45, rating: 4.1, eta: '15–20 min', veg: true, cuisine: 'Street Food',
    emoji: '🥙',
    imageUrl: 'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd3', restaurant: 'The Egg House', name: 'Egg Bhurji + Pav',
    price: 75, rating: 4.4, eta: '20–25 min', veg: false, cuisine: 'Egg Specials',
    emoji: '🍳',
    imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd4', restaurant: 'Green Bowl', name: 'Paneer Butter Masala + Roti',
    price: 149, rating: 4.5, eta: '30–35 min', veg: true, cuisine: 'North Indian',
    emoji: '🧆',
    imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd5', restaurant: 'Noodle Nest', name: 'Veg Hakka Noodles',
    price: 110, rating: 4.2, eta: '20–25 min', veg: true, cuisine: 'Chinese',
    emoji: '🍜',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd6', restaurant: 'Spice Route', name: 'Chicken Biryani',
    price: 179, rating: 4.6, eta: '35–40 min', veg: false, cuisine: 'Biryani',
    emoji: '🍚',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd7', restaurant: 'Dosa Corner', name: 'Masala Dosa',
    price: 69, rating: 4.3, eta: '15–20 min', veg: true, cuisine: 'South Indian',
    emoji: '🫓',
    imageUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd8', restaurant: 'Burger Bros', name: 'Veg Zinger Burger + Fries',
    price: 129, rating: 4.0, eta: '25–30 min', veg: true, cuisine: 'Fast Food',
    emoji: '🍔',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd9', restaurant: 'Chai & Snacks', name: 'Samosa (4 pcs) + Chai',
    price: 55, rating: 4.2, eta: '10–15 min', veg: true, cuisine: 'Snacks',
    emoji: '🫖',
    imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd10', restaurant: 'Rolls & More', name: 'Paneer Kathi Roll',
    price: 95, rating: 4.3, eta: '20–25 min', veg: true, cuisine: 'Rolls',
    emoji: '🌯',
    imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd11', restaurant: 'Rolls & More', name: 'Chicken Kathi Roll',
    price: 115, rating: 4.4, eta: '20–25 min', veg: false, cuisine: 'Rolls',
    emoji: '🌯',
    imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd12', restaurant: 'Idli Palace', name: 'Idli Vada Combo (4+2)',
    price: 60, rating: 4.1, eta: '15–20 min', veg: true, cuisine: 'South Indian',
    emoji: '🫔',
    imageUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd13', restaurant: 'Thali Wala', name: 'Full Veg Thali',
    price: 139, rating: 4.5, eta: '30–35 min', veg: true, cuisine: 'North Indian',
    emoji: '🍽️',
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd14', restaurant: 'Pizza Pocket', name: 'Margherita Pizza (6 inch)',
    price: 99, rating: 3.9, eta: '25–30 min', veg: true, cuisine: 'Pizza',
    emoji: '🍕',
    imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd15', restaurant: 'The Egg House', name: 'Omelette + Toast',
    price: 65, rating: 4.2, eta: '15–20 min', veg: false, cuisine: 'Breakfast',
    emoji: '🥚',
    imageUrl: 'https://images.unsplash.com/photo-1612240498936-65f5101365d2?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd16', restaurant: 'Mumbai Bites', name: 'Misal Pav',
    price: 79, rating: 4.4, eta: '20–25 min', veg: true, cuisine: 'Maharashtra',
    emoji: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd17', restaurant: 'Dosa Corner', name: 'Rava Upma + Vada',
    price: 55, rating: 4.0, eta: '15–20 min', veg: true, cuisine: 'Breakfast',
    emoji: '🥘',
    imageUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd18', restaurant: 'Noodle Nest', name: 'Veg Fried Rice',
    price: 90, rating: 4.1, eta: '20–25 min', veg: true, cuisine: 'Chinese',
    emoji: '🍚',
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd19', restaurant: 'Spice Route', name: 'Paneer Tikka Wrap',
    price: 125, rating: 4.3, eta: '25–30 min', veg: true, cuisine: 'Wraps',
    emoji: '🌮',
    imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=85',
  },
  {
    id: 'd20', restaurant: 'Chai & Snacks', name: 'Bread Pakora + Chutney',
    price: 40, rating: 4.0, eta: '10–15 min', veg: true, cuisine: 'Snacks',
    emoji: '🫓',
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=85',
  },
];

export const MOCK_INSTAMART_ITEMS = [
  { id: 'g1',  name: 'Eggs (6 pack)',         price: 54,  unit: '6 pcs',   emoji: '🥚', category: 'Dairy & Eggs',
    imageUrl: 'https://images.unsplash.com/photo-1606755456206-b25206cde27e?auto=format&fit=crop&w=200&q=70' },
  { id: 'g2',  name: 'Bread (400g)',           price: 35,  unit: '1 loaf',  emoji: '🍞', category: 'Bakery',
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=200&q=70' },
  { id: 'g3',  name: 'Milk (500ml)',           price: 28,  unit: '500 ml',  emoji: '🥛', category: 'Dairy & Eggs',
    imageUrl: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=200&q=70' },
  { id: 'g4',  name: 'Banana (6 pcs)',         price: 30,  unit: '6 pcs',   emoji: '🍌', category: 'Fruits',
    imageUrl: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=200&q=70' },
  { id: 'g5',  name: 'Instant Noodles (5pk)',  price: 65,  unit: '5 packs', emoji: '🍜', category: 'Instant Food',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=200&q=70' },
  { id: 'g6',  name: 'Peanut Butter (200g)',   price: 89,  unit: '200g',    emoji: '🥜', category: 'Spreads',
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=200&q=70' },
  { id: 'g7',  name: 'Mixed Nuts (100g)',       price: 79,  unit: '100g',    emoji: '🌰', category: 'Snacks',
    imageUrl: 'https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&w=200&q=70' },
  { id: 'g8',  name: 'Greek Yogurt (200g)',     price: 45,  unit: '200g',    emoji: '🥣', category: 'Dairy & Eggs',
    imageUrl: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=200&q=70' },
  { id: 'g9',  name: 'Orange (4 pcs)',          price: 40,  unit: '4 pcs',   emoji: '🍊', category: 'Fruits',
    imageUrl: 'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=200&q=70' },
  { id: 'g10', name: 'Oats (500g)',             price: 75,  unit: '500g',    emoji: '🌾', category: 'Cereals',
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=200&q=70' },
  { id: 'g11', name: 'Cheese Slices (8 pcs)',   price: 55,  unit: '8 pcs',   emoji: '🧀', category: 'Dairy & Eggs',
    imageUrl: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a318?auto=format&fit=crop&w=200&q=70' },
  { id: 'g12', name: 'Tomatoes (500g)',         price: 25,  unit: '500g',    emoji: '🍅', category: 'Vegetables',
    imageUrl: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=200&q=70' },
  { id: 'g13', name: 'Green Tea (25 bags)',     price: 60,  unit: '25 bags', emoji: '🍵', category: 'Beverages',
    imageUrl: 'https://images.unsplash.com/photo-1563822249366-3efb23b8e0c9?auto=format&fit=crop&w=200&q=70' },
  { id: 'g14', name: 'Dark Chocolate (50g)',    price: 45,  unit: '50g',     emoji: '🍫', category: 'Snacks',
    imageUrl: 'https://images.unsplash.com/photo-1481391243133-f96216dcb5d2?auto=format&fit=crop&w=200&q=70' },
  { id: 'g15', name: 'Protein Bar',             price: 55,  unit: '1 bar',   emoji: '🍬', category: 'Snacks',
    imageUrl: 'https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&w=200&q=70' },
];

// Smart Switch suggested basket (budget-friendly)
export const RESCUE_BASKET = [
  { id: 'g1', name: 'Eggs (6 pack)',        price: 54, unit: '6 pcs',   emoji: '🥚', category: 'Dairy & Eggs' },
  { id: 'g2', name: 'Bread (400g)',         price: 35, unit: '1 loaf',  emoji: '🍞', category: 'Bakery' },
  { id: 'g3', name: 'Milk (500ml)',         price: 28, unit: '500 ml',  emoji: '🥛', category: 'Dairy & Eggs' },
  { id: 'g4', name: 'Banana (6 pcs)',       price: 30, unit: '6 pcs',   emoji: '🍌', category: 'Fruits' },
  { id: 'g5', name: 'Instant Noodles (5pk)',price: 65, unit: '5 packs', emoji: '🍜', category: 'Instant Food' },
];

export const MOCK_DINEOUT_RESTAURANTS = [
  {
    id: 'r1', name: 'The Campus Cafe', cuisine: 'Multi-Cuisine',
    offer: '20% off on total bill',
    slots: ['12:00 PM', '1:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'],
    avgCostForTwo: 400, rating: 4.3, emoji: '☕', area: 'Campus',
    imageUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'r2', name: 'Spice Garden', cuisine: 'North Indian',
    offer: 'Free dessert on 2+ people',
    slots: ['1:00 PM', '2:00 PM', '7:30 PM', '8:30 PM'],
    avgCostForTwo: 600, rating: 4.5, emoji: '🌿', area: 'Near Campus',
    imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'r3', name: 'Pizza Republic', cuisine: 'Italian / Fast Food',
    offer: '1+1 on pizzas (weekend only)',
    slots: ['12:00 PM', '1:00 PM', '6:00 PM', '7:00 PM', '8:00 PM'],
    avgCostForTwo: 500, rating: 4.2, emoji: '🍕', area: 'Near Campus',
    imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'r4', name: 'Desi Dhaba', cuisine: 'Punjabi',
    offer: '₹100 off on ₹500+',
    slots: ['12:30 PM', '1:30 PM', '7:00 PM', '8:00 PM', '9:00 PM'],
    avgCostForTwo: 350, rating: 4.4, emoji: '🫕', area: 'Main Road',
    imageUrl: 'https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'r5', name: 'Coastal Kitchen', cuisine: 'South Indian / Seafood',
    offer: '15% off on dine-in',
    slots: ['1:00 PM', '2:00 PM', '7:00 PM', '8:00 PM'],
    avgCostForTwo: 700, rating: 4.6, emoji: '🌊', area: 'City Centre',
    imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=500&q=80',
  },
];

export const MOCK_FRIENDS = [
  { id: 'f1', name: 'Priya',  avatar: '👩'   },
  { id: 'f2', name: 'Arjun',  avatar: '👨'   },
  { id: 'f3', name: 'Sneha',  avatar: '👩‍🦱' },
  { id: 'f4', name: 'Rahul',  avatar: '🧑'   },
  { id: 'f5', name: 'Kavya',  avatar: '👩‍🦰' },
  { id: 'f6', name: 'Dev',    avatar: '👨‍🦱' },
];

export const DEMO_PRESETS = {
  day5: {
    label: 'Day 5 (Normal)',
    dayOfMonth: 5, monthlyBudget: 4500, spentSoFar: 650, treatFund: 90,
    description: 'Early month, on track',
  },
  day12: {
    label: 'Day 12 (Slightly behind)',
    dayOfMonth: 12, monthlyBudget: 4500, spentSoFar: 1980, treatFund: 45,
    description: 'Spending a bit fast',
  },
  day22: {
    label: 'Day 22 (Tight week)',
    dayOfMonth: 22, monthlyBudget: 4500, spentSoFar: 3600, treatFund: 20,
    description: 'Smart Switch triggers',
  },
  day25: {
    label: 'Day 25 (Weekend)',
    dayOfMonth: 25, monthlyBudget: 4500, spentSoFar: 3900, treatFund: 10,
    description: 'Rescue Plan active',
  },
  lowBudget: {
    label: 'Simulate low budget',
    dayOfMonth: 23, monthlyBudget: 4500, spentSoFar: 4100, treatFund: 0,
    description: 'Emergency rescue plan',
  },
};

export const MOCK_ORDER_HISTORY = [
  { id: 'o_hist1', type: 'food',     items: [{ name: 'Dal Makhani + Rice', price: 89  }], total: 89,  status: 'Delivered', date: '2 days ago', emoji: '🍛' },
  { id: 'o_hist2', type: 'instamart',items: [{ name: 'Eggs, Bread, Milk',  price: 117 }], total: 117, status: 'Delivered', date: '3 days ago', emoji: '🛒' },
  { id: 'o_hist3', type: 'dineout',  items: [{ name: 'Spice Garden',       price: 240 }], total: 240, status: 'Completed', date: '5 days ago', emoji: '🍽️' },
];
