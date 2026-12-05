import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

// Initial seed recipes with high-quality details, nutrition, and steps
const INITIAL_RECIPES = [
  {
    id: 'rec_1',
    title: 'Traditional Chicken Karahi',
    cuisine: 'Pakistani / Desi',
    category: 'Main Course',
    difficulty: 'Medium',
    prepTime: 15,
    cookTime: 30,
    servings: 4,
    calories: 420,
    protein: 38,
    carbs: 8,
    fat: 26,
    tags: ['Halal', 'High Protein', 'Gluten Free', 'Classic'],
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
    description: 'Wok-cooked tender chicken in a spicy tomato and ginger gravy infused with roasted cumin, coriander, and fresh green chilies.',
    ingredients: [
      { name: 'Chicken', amount: 800, unit: 'g', category: 'Meat & Poultry' },
      { name: 'Tomatoes', amount: 4, unit: 'medium', category: 'Vegetables' },
      { name: 'Ginger', amount: 2, unit: 'tbsp (julienned)', category: 'Spices & Herbs' },
      { name: 'Garlic', amount: 1.5, unit: 'tbsp (crushed)', category: 'Spices & Herbs' },
      { name: 'Green Chilies', amount: 4, unit: 'whole', category: 'Vegetables' },
      { name: 'Cooking Oil', amount: 4, unit: 'tbsp', category: 'Sauces & Oils' },
      { name: 'Black Pepper', amount: 1, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Coriander Seeds', amount: 1, unit: 'tbsp (crushed)', category: 'Spices & Herbs' },
      { name: 'Salt', amount: 1, unit: 'tsp', category: 'Spices & Herbs' }
    ],
    instructions: [
      { step: 1, text: 'Heat oil in a wok (karahi) over medium-high heat. Add crushed garlic and chicken pieces.', timer: 5, tip: 'Sauté until chicken changes color to white.' },
      { step: 2, text: 'Add chopped tomatoes cut in halves and salt. Cover and let steam until tomato skins soften.', timer: 8, tip: 'Peel off the tomato skins with tongs once soft.' },
      { step: 3, text: 'Cook uncovered on high flame, continuously mashing tomatoes into a thick gravy.', timer: 7, tip: 'Bhunai (stir-frying) is the secret to an authentic flavor.' },
      { step: 4, text: 'Add crushed coriander seeds, freshly cracked black pepper, and sliced green chilies.', timer: 5, tip: 'Keep stirring until oil separates at the edges.' },
      { step: 5, text: 'Garnish with fresh ginger juliennes and fresh coriander. Serve hot with naan.', timer: 0, tip: 'Best enjoyed sizzling directly from the karahi.' }
    ]
  },
  {
    id: 'rec_2',
    title: 'Creamy Garlic Butter Chicken Alfredo',
    cuisine: 'Italian / Continental',
    category: 'Pasta & Noodles',
    difficulty: 'Easy',
    prepTime: 10,
    cookTime: 20,
    servings: 3,
    calories: 580,
    protein: 42,
    carbs: 45,
    fat: 25,
    tags: ['Comfort Food', 'High Protein'],
    image: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80',
    description: 'Golden pan-seared chicken breast tossed in a rich, velvety parmesan cream sauce with tender fettuccine noodles.',
    ingredients: [
      { name: 'Fettuccine Pasta', amount: 250, unit: 'g', category: 'Grains & Staples' },
      { name: 'Chicken Breast', amount: 400, unit: 'g', category: 'Meat & Poultry' },
      { name: 'Heavy Cream', amount: 1, unit: 'cup', category: 'Dairy' },
      { name: 'Parmesan Cheese', amount: 0.5, unit: 'cup (grated)', category: 'Dairy' },
      { name: 'Butter', amount: 2, unit: 'tbsp', category: 'Dairy' },
      { name: 'Garlic', amount: 3, unit: 'cloves (minced)', category: 'Spices & Herbs' },
      { name: 'Olive Oil', amount: 1, unit: 'tbsp', category: 'Sauces & Oils' },
      { name: 'Black Pepper', amount: 0.5, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Salt', amount: 1, unit: 'tsp', category: 'Spices & Herbs' }
    ],
    instructions: [
      { step: 1, text: 'Boil pasta in salted water until al dente according to package instructions. Reserve 1/2 cup pasta water.', timer: 10, tip: 'Do not rinse pasta after draining.' },
      { step: 2, text: 'Season chicken strips with salt and pepper. Sear in olive oil over medium-high heat until golden brown.', timer: 6, tip: 'Cook 3 minutes per side.' },
      { step: 3, text: 'Melt butter in the same pan, sauté minced garlic for 30 seconds until fragrant.', timer: 1, tip: 'Watch carefully so garlic does not burn.' },
      { step: 4, text: 'Pour in heavy cream and bring to a gentle simmer. Whisk in grated parmesan cheese until melted and smooth.', timer: 3, tip: 'Add a splash of pasta water if sauce gets too thick.' },
      { step: 5, text: 'Toss pasta and cooked chicken into the velvety sauce. Serve with extra parmesan.', timer: 1, tip: 'Garnish with freshly chopped parsley.' }
    ]
  },
  {
    id: 'rec_3',
    title: 'Aromatic Chicken Biryani',
    cuisine: 'Pakistani / Desi',
    category: 'Rice Dishes',
    difficulty: 'Hard',
    prepTime: 25,
    cookTime: 40,
    servings: 6,
    calories: 550,
    protein: 34,
    carbs: 62,
    fat: 18,
    tags: ['Halal', 'Party Favorite', 'Gluten Free'],
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    description: 'The crowning jewel of South Asian cuisine: fragrant basmati rice layered with spiced marinated chicken, saffron milk, and fried onions.',
    ingredients: [
      { name: 'Basmati Rice', amount: 500, unit: 'g', category: 'Grains & Staples' },
      { name: 'Chicken', amount: 800, unit: 'g', category: 'Meat & Poultry' },
      { name: 'Yogurt', amount: 1, unit: 'cup', category: 'Dairy' },
      { name: 'Onions', amount: 3, unit: 'large (sliced)', category: 'Vegetables' },
      { name: 'Tomatoes', amount: 3, unit: 'medium', category: 'Vegetables' },
      { name: 'Ginger Garlic Paste', amount: 2, unit: 'tbsp', category: 'Spices & Herbs' },
      { name: 'Garam Masala', amount: 1, unit: 'tbsp', category: 'Spices & Herbs' },
      { name: 'Red Chili Powder', amount: 1.5, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Mint Leaves', amount: 0.5, unit: 'bunch', category: 'Spices & Herbs' },
      { name: 'Cooking Oil', amount: 0.5, unit: 'cup', category: 'Sauces & Oils' }
    ],
    instructions: [
      { step: 1, text: 'Marinate chicken with yogurt, ginger garlic paste, red chili, garam masala, and salt for at least 30 minutes.', timer: 30, tip: 'Overnight marinade gives maximum depth of flavor.' },
      { step: 2, text: 'Deep fry sliced onions until crisp and golden brown (Birista). Drain on paper towels.', timer: 10, tip: 'Remove while slightly lighter than target brown as they continue cooking.' },
      { step: 3, text: 'Cook marinated chicken with tomatoes and half of fried onions until chicken is tender and gravy is thick.', timer: 20, tip: 'Gravy must have oil floating on top.' },
      { step: 4, text: 'Parboil soaked basmati rice with whole spices until 70% cooked (grain has slight bite).', timer: 7, tip: 'Drain rice thoroughly.' },
      { step: 5, text: 'Layer chicken masala, parboiled rice, mint leaves, remaining fried onions, and saffron milk in a heavy pot. Seal tightly and steam (Dum) on low heat.', timer: 15, tip: 'Use a tawa under the pot for even heat distribution.' }
    ]
  },
  {
    id: 'rec_4',
    title: 'Quick Veggie Egg Fried Rice',
    cuisine: 'Asian / Chinese',
    category: 'Quick Meals',
    difficulty: 'Easy',
    prepTime: 10,
    cookTime: 12,
    servings: 2,
    calories: 360,
    protein: 14,
    carbs: 52,
    fat: 10,
    tags: ['Vegetarian', 'Quick 15-min', 'Budget Friendly'],
    image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80',
    description: 'High-heat wok-tossed jasmine rice with fluffy scrambled eggs, sweet carrots, crunchy green peas, and scallions.',
    ingredients: [
      { name: 'Cooked Rice', amount: 3, unit: 'cups (cold/day-old)', category: 'Grains & Staples' },
      { name: 'Eggs', amount: 3, unit: 'large', category: 'Dairy' },
      { name: 'Green Scallions', amount: 3, unit: 'stalks', category: 'Vegetables' },
      { name: 'Carrots', amount: 1, unit: 'small (diced)', category: 'Vegetables' },
      { name: 'Soy Sauce', amount: 2, unit: 'tbsp', category: 'Sauces & Oils' },
      { name: 'Sesame Oil', amount: 1, unit: 'tsp', category: 'Sauces & Oils' },
      { name: 'Garlic', amount: 2, unit: 'cloves (minced)', category: 'Spices & Herbs' },
      { name: 'Cooking Oil', amount: 2, unit: 'tbsp', category: 'Sauces & Oils' }
    ],
    instructions: [
      { step: 1, text: 'Heat 1 tbsp oil in a smoking-hot wok. Pour in beaten eggs and scramble rapidly for 45 seconds until soft curd forms. Set aside.', timer: 1, tip: 'Do not overcook the eggs.' },
      { step: 2, text: 'Add remaining oil, sauté garlic and carrots on high flame for 2 minutes.', timer: 2, tip: 'Keep vegetables crisp.' },
      { step: 3, text: 'Add cold cooked rice. Break up clumps with the spatula and toss vigorously on high heat.', timer: 3, tip: 'Cold day-old rice prevents sogginess.' },
      { step: 4, text: 'Drizzle soy sauce and sesame oil around the rim of the wok for wok-hei aroma.', timer: 2, tip: 'Tossing quickly distributes seasoning evenly.' },
      { step: 5, text: 'Fold in scrambled eggs and chopped green scallions. Toss for 1 more minute and serve.', timer: 1, tip: 'Serve immediately with chili crisp or sriracha.' }
    ]
  },
  {
    id: 'rec_5',
    title: 'Mediterranean Herb Grilled Chicken Salad',
    cuisine: 'Mediterranean / Healthy',
    category: 'Salads & Bowls',
    difficulty: 'Easy',
    prepTime: 12,
    cookTime: 10,
    servings: 2,
    calories: 340,
    protein: 36,
    carbs: 12,
    fat: 16,
    tags: ['Keto', 'Low Carb', 'High Protein', 'Gluten Free'],
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    description: 'Herb-crusted juicy chicken breast strips over crisp romaine lettuce, cherry tomatoes, cucumbers, kalamata olives, and tangy lemon vinaigrette.',
    ingredients: [
      { name: 'Chicken Breast', amount: 350, unit: 'g', category: 'Meat & Poultry' },
      { name: 'Cucumbers', amount: 1, unit: 'medium', category: 'Vegetables' },
      { name: 'Tomatoes', amount: 1, unit: 'cup (cherry or diced)', category: 'Vegetables' },
      { name: 'Lemon Juice', amount: 2, unit: 'tbsp', category: 'Produce' },
      { name: 'Olive Oil', amount: 2, unit: 'tbsp', category: 'Sauces & Oils' },
      { name: 'Dried Oregano', amount: 1, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Garlic', amount: 1, unit: 'clove (minced)', category: 'Spices & Herbs' },
      { name: 'Salt', amount: 0.5, unit: 'tsp', category: 'Spices & Herbs' }
    ],
    instructions: [
      { step: 1, text: 'Toss chicken breast in 1 tbsp olive oil, lemon juice, minced garlic, oregano, and salt.', timer: 5, tip: 'Pound chicken to even thickness for uniform grilling.' },
      { step: 2, text: 'Grill or pan-sear chicken on medium-high heat for 4-5 minutes per side until 165°F internal temperature.', timer: 10, tip: 'Let rest for 4 minutes before slicing to lock in juices.' },
      { step: 3, text: 'In a large salad bowl, combine sliced cucumbers and diced fresh tomatoes.', timer: 3, tip: 'Add greens or olives if available.' },
      { step: 4, text: 'Whisk remaining olive oil, lemon juice, salt, and black pepper into an emulsified dressing.', timer: 2, tip: 'Taste and adjust acidity to your liking.' },
      { step: 5, text: 'Top salad with warm sliced chicken breast and drizzle with lemon herb dressing.', timer: 1, tip: 'Add feta cheese for extra savory creaminess.' }
    ]
  },
  {
    id: 'rec_6',
    title: 'Comforting Daal Chawal (Lentil Soup with Cumin Rice)',
    cuisine: 'Pakistani / Desi',
    category: 'Comfort Food',
    difficulty: 'Easy',
    prepTime: 10,
    cookTime: 25,
    servings: 4,
    calories: 390,
    protein: 16,
    carbs: 68,
    fat: 7,
    tags: ['Vegetarian', 'Vegan', 'Halal', 'Budget Friendly'],
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    description: 'Golden yellow lentils simmered with turmeric and garlic, crowned with a sizzling cumin, chili, and garlic tempering (tarka), served with cumin rice.',
    ingredients: [
      { name: 'Yellow Lentils (Daal)', amount: 1.5, unit: 'cups', category: 'Grains & Staples' },
      { name: 'Basmati Rice', amount: 2, unit: 'cups', category: 'Grains & Staples' },
      { name: 'Garlic', amount: 5, unit: 'cloves', category: 'Spices & Herbs' },
      { name: 'Cumin Seeds', amount: 1, unit: 'tbsp', category: 'Spices & Herbs' },
      { name: 'Turmeric Powder', amount: 0.5, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Red Chili Powder', amount: 0.5, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Cooking Oil', amount: 3, unit: 'tbsp', category: 'Sauces & Oils' },
      { name: 'Salt', amount: 1.5, unit: 'tsp', category: 'Spices & Herbs' }
    ],
    instructions: [
      { step: 1, text: 'Rinse lentils. Add to pot with 4 cups water, turmeric, red chili powder, 2 crushed garlic cloves, and salt.', timer: 20, tip: 'Simmer until lentils are completely soft and mushy.' },
      { step: 2, text: 'Whisk lentils with a hand whisk for a silky smooth consistency.', timer: 2, tip: 'Adjust water to your desired soup thickness.' },
      { step: 3, text: 'Prepare Tarka: heat oil in small frying pan, add sliced garlic and cumin seeds until sizzling and aromatic.', timer: 2, tip: 'Watch closely; cumin burns easily!' },
      { step: 4, text: 'Pour sizzling tarka immediately into the daal pot and cover with lid for 2 minutes to trap aroma.', timer: 2, tip: 'Listen for the signature sizzle sound!' },
      { step: 5, text: 'Serve steaming hot daal over fragrant boiled basmati rice with pickle and salad.', timer: 1, tip: 'A squeeze of fresh lemon takes it to the next level.' }
    ]
  },
  {
    id: 'rec_7',
    title: 'Cheesy Stuffed Omelette',
    cuisine: 'Continental / Breakfast',
    category: 'Breakfast',
    difficulty: 'Easy',
    prepTime: 5,
    cookTime: 5,
    servings: 1,
    calories: 290,
    protein: 19,
    carbs: 3,
    fat: 22,
    tags: ['Keto', 'Quick 15-min', 'Vegetarian'],
    image: 'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=800&q=80',
    description: 'Fluffy golden three-egg omelette loaded with melted cheese, diced onions, tomatoes, and herbs.',
    ingredients: [
      { name: 'Eggs', amount: 3, unit: 'large', category: 'Dairy' },
      { name: 'Cheddar / Mozzarella Cheese', amount: 0.25, unit: 'cup (shredded)', category: 'Dairy' },
      { name: 'Onions', amount: 2, unit: 'tbsp (finely diced)', category: 'Vegetables' },
      { name: 'Tomatoes', amount: 2, unit: 'tbsp (seeded & diced)', category: 'Vegetables' },
      { name: 'Butter', amount: 1, unit: 'tbsp', category: 'Dairy' },
      { name: 'Salt', amount: 0.25, unit: 'tsp', category: 'Spices & Herbs' },
      { name: 'Black Pepper', amount: 0.25, unit: 'tsp', category: 'Spices & Herbs' }
    ],
    instructions: [
      { step: 1, text: 'Whisk eggs with a pinch of salt and black pepper until completely combined and frothy.', timer: 1, tip: 'Whisking incorporates air for fluffiness.' },
      { step: 2, text: 'Melt butter in a non-stick skillet over medium heat.', timer: 1, tip: 'Coat pan evenly.' },
      { step: 3, text: 'Pour in eggs. As edges begin to set, gently push them toward center, tilting pan.', timer: 2, tip: 'Keep heat medium-low so eggs stay tender.' },
      { step: 4, text: 'Scatter cheese, onions, and tomatoes over one half of the omelette.', timer: 1, tip: 'Turn off heat so residual heat melts the cheese.' },
      { step: 5, text: 'Fold empty half over filling and slide onto plate.', timer: 1, tip: 'Serve warm with toasted bread.' }
    ]
  }
];

// Initial demo user: password is 'password123'
const DEMO_USER_HASH = bcrypt.hashSync('password123', 10);

const INITIAL_GIGS = [
  // 1. Desi Catering
  {
    id: 'gig_1',
    chefId: 'user_chef_demo',
    chefName: 'Chef Rahool Khan',
    chefAvatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Verified Executive Chef',
    title: 'Authentic Hyderabadi Dum Biryani with fresh mint raita & kachumber salad',
    category: 'Desi Catering',
    cuisine: 'Pakistani / Mughlai',
    pricePerPortion: 14,
    minPortions: 4,
    deliveryTime: '3 hours notice',
    rating: 4.9,
    reviewsCount: 84,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    description: 'Slow-cooked aged Basmati rice layered with tender marinated chicken or mutton, infused with saffron milk, crispy fried onions (Birista), and fragrant spices. Comes with fresh mint raita and kachumber salad.',
    ingredientsIncluded: ['Aged Basmati Rice', 'Fresh Chicken/Mutton', 'Pure Desi Ghee', 'Saffron', 'Mint & Coriander', 'Homemade Biryani Masala'],
    chefBio: 'Executive Chef with 8+ years of experience in royal Mughlai and authentic Pakistani banquet catering.'
  },
  {
    id: 'gig_2',
    chefId: 'user_chef_7',
    chefName: 'Chef Ranveer Brar',
    chefAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Celebrity Master Chef',
    title: 'Royal Mughlai Butter Chicken (Murgh Makhani) with Tandoori Garlic Naans',
    category: 'Desi Catering',
    cuisine: 'North Indian / Mughlai',
    pricePerPortion: 16,
    minPortions: 4,
    deliveryTime: '4 hours notice',
    rating: 4.9,
    reviewsCount: 112,
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
    description: 'Tandoori marinated chicken simmered in a velvety tomato gravy infused with cashews, butter, honey, and dried fenugreek (kasuri methi). Served with pillowy garlic naans.',
    ingredientsIncluded: ['Tandoori Spiced Chicken', 'San Marzano Tomato Purée', 'White Butter', 'Cashew Paste', 'Kasuri Methi'],
    chefBio: 'Specializing in royal court Mughlai gastronomy and luxury banquet buffets.'
  },
  {
    id: 'gig_3',
    chefId: 'user_chef_tariq',
    chefName: 'Chef Tariq Shinwari',
    chefAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Heritage Meat Artisan',
    title: 'Traditional Shinwari Mutton Karahi & Peshawari Chapli Kebabs Feast',
    category: 'Desi Catering',
    cuisine: 'Pashtun / Shinwari',
    pricePerPortion: 19,
    minPortions: 3,
    deliveryTime: '2-3 hours notice',
    rating: 5.0,
    reviewsCount: 67,
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    description: 'Authentic Khyber Pass style tender mutton slow-braised in rendered lamb fat, juicy tomatoes, and fresh ginger without heavy spices. Paired with crispy pomegranate-infused chapli kebabs.',
    ingredientsIncluded: ['Prime Goat Mutton', 'Organic Tomatoes', 'Fresh Ginger Matchsticks', 'Green Chilies', 'Pomegranate Seeds'],
    chefBio: 'Direct descendant of traditional Shinwari barbecue and karahi masters from Peshawar.'
  },

  // 2. Italian Pasta
  {
    id: 'gig_4',
    chefId: 'user_chef_2',
    chefName: 'Chef Sarah Rossi',
    chefAvatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Handmade Pasta Artisan',
    title: 'Fresh Handmade Fettuccine Alfredo & Truffle Gnocchi Meal Box',
    category: 'Italian Pasta',
    cuisine: 'Italian',
    pricePerPortion: 16,
    minPortions: 2,
    deliveryTime: 'Same day (3 hours)',
    rating: 5.0,
    reviewsCount: 95,
    image: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80',
    description: 'Fresh pasta rolled from scratch using Italian semolina and farm-fresh egg yolks, tossed in 24-month aged Parmigiano-Reggiano butter cream sauce with summer black truffles.',
    ingredientsIncluded: ['00 Italian Flour', 'Parmigiano-Reggiano', 'French Butter', 'Fresh Black Truffle Oil', 'Heavy Cream'],
    chefBio: 'Culinary Institute trained pasta artisan specializing in authentic Northern Italian cuisine.'
  },
  {
    id: 'gig_5',
    chefId: 'user_chef_marco',
    chefName: 'Chef Marco Bellini',
    chefAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Certified Pizzaiolo & Pastaio',
    title: 'Neapolitan Lasagna Bolognese al Forno with Crispy Herb Focaccia',
    category: 'Italian Pasta',
    cuisine: 'Italian / Neapolitan',
    pricePerPortion: 18,
    minPortions: 2,
    deliveryTime: '4 hours notice',
    rating: 4.9,
    reviewsCount: 58,
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
    description: '7-layer slow-baked lasagna layered with rich Angus beef ragù, silky nutmeg béchamel sauce, fresh mozzarella fior di latte, and rosemary sea-salt focaccia.',
    ingredientsIncluded: ['Angus Beef Ragù', 'Handmade Pasta Sheets', 'Nutmeg Béchamel', 'Fior di Latte Mozzarella', 'Fresh Rosemary Focaccia'],
    chefBio: 'Florence-born chef sharing generational Italian family recipes cooked with slow-simmered passion.'
  },
  {
    id: 'gig_6',
    chefId: 'user_chef_matteo',
    chefName: 'Chef Matteo Ricci',
    chefAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Roman Culinary Master',
    title: 'Artisan Rigatoni alla Carbonara with Crispy Guanciale & Pecorino',
    category: 'Italian Pasta',
    cuisine: 'Roman Italian',
    pricePerPortion: 17,
    minPortions: 2,
    deliveryTime: '2 hours notice',
    rating: 4.8,
    reviewsCount: 42,
    image: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=800&q=80',
    description: 'True authentic Roman carbonara prepared without heavy cream or peas. Emulsified farm egg yolks, Pecorino Romano DOP, crackling crispy cured guanciale, and toasted Tellicherry black pepper.',
    ingredientsIncluded: ['Bronze-Die Rigatoni', 'Cured Italian Guanciale', 'Pecorino Romano DOP', 'Organic Pasture Egg Yolks', 'Black Peppercorns'],
    chefBio: 'Traditionalist Roman pasta chef strictly committed to authentic heritage technique.'
  },

  // 3. Healthy Meal Prep
  {
    id: 'gig_7',
    chefId: 'user_chef_4',
    chefName: 'Chef Maya Lin',
    chefAvatar: 'https://images.unsplash.com/photo-1595273670150-bd0c3c392e46?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Healthy Meal Prep Pro',
    title: 'High-Protein Macro Balanced Keto & Fitness Weekly Meal Prep Box',
    category: 'Healthy Meal Prep',
    cuisine: 'Clean Eating / Keto',
    pricePerPortion: 14,
    minPortions: 5,
    deliveryTime: 'Same day delivery',
    rating: 4.9,
    reviewsCount: 92,
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    description: 'Macro-calculated meals (42g protein, under 420 kcal). Lemon-herb grilled chicken breasts, charred broccoli crowns, quinoa pilaf, and roasted sweet potatoes in BPA-free vacuum containers.',
    ingredientsIncluded: ['Organic Chicken Breast', 'Extra Virgin Olive Oil', 'Steamed Greens', 'Quinoa', 'Macro Nutrition Label'],
    chefBio: 'Certified nutritionist and meal-prep chef helping fitness enthusiasts and busy executives eat clean.'
  },
  {
    id: 'gig_8',
    chefId: 'user_chef_liam',
    chefName: 'Chef Liam Vance',
    chefAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Nutrition & Wellness Chef',
    title: 'Mediterranean Grilled Salmon & Avocado Quinoa Power Bowls',
    category: 'Healthy Meal Prep',
    cuisine: 'Mediterranean / Healthy',
    pricePerPortion: 18,
    minPortions: 3,
    deliveryTime: '3 hours notice',
    rating: 5.0,
    reviewsCount: 61,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    description: 'Wild-caught Norwegian salmon fillets seared in cold-pressed olive oil, paired with tricolor quinoa, Hass avocado, heirloom cherry tomatoes, and tahini-dill vinaigrette.',
    ingredientsIncluded: ['Norwegian Salmon', 'Organic Quinoa', 'Hass Avocado', 'Heirloom Cherry Tomatoes', 'Lemon Tahini Dressing'],
    chefBio: 'Holistic culinary wellness advocate crafting anti-inflammatory superfood meals.'
  },
  {
    id: 'gig_9',
    chefId: 'user_chef_chloe',
    chefName: 'Chef Chloe Dupont',
    chefAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Plant-Based Nutritionist',
    title: 'Plant-Based High-Protein Macro Bowls with Marinated Tofu & Edamame',
    category: 'Healthy Meal Prep',
    cuisine: 'Vegan / Plant-Based',
    pricePerPortion: 13,
    minPortions: 4,
    deliveryTime: '4 hours notice',
    rating: 4.8,
    reviewsCount: 35,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    description: 'Golden crispy sesame-crusted organic tofu steaks, shelled edamame, sautéed rainbow kale, roasted chickpea crunch, and ginger-peanut dressing.',
    ingredientsIncluded: ['Organic Extra-Firm Tofu', 'Shelled Edamame', 'Rainbow Kale', 'Toasted Sesame Seeds', 'Ginger Peanut Sauce'],
    chefBio: 'Culinary plant-based chef certified in functional nutrition and performance vegan diets.'
  },

  // 4. Live BBQ
  {
    id: 'gig_10',
    chefId: 'user_chef_3',
    chefName: 'Chef Ahmed Al-Mansoor',
    chefAvatar: 'https://images.unsplash.com/photo-1607631568010-a87245c0daf8?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Live BBQ Pitmaster',
    title: 'Live Charcoal BBQ Chicken Tikka, Seekh Kebabs & Clay Oven Naan',
    category: 'Live BBQ',
    cuisine: 'Middle Eastern / Pakistani BBQ',
    pricePerPortion: 18,
    minPortions: 6,
    deliveryTime: '24 hours notice (Live setup)',
    rating: 4.9,
    reviewsCount: 110,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
    description: 'Smoky live grilled meats marinated for 24 hours in raw papaya, freshly ground spices, and Kashmiri chilies. Served sizzling directly off coal skewers with hot clay-oven garlic naans.',
    ingredientsIncluded: ['Charcoal-Grilled Chicken & Beef', 'Fresh Naan Breads', 'Special Mint Chutney', 'Imli Sauce', 'Pickled Red Onions'],
    chefBio: 'Grill master specializing in private terrace BBQ parties, wedding feasts, and live event grilling.'
  },
  {
    id: 'gig_11',
    chefId: 'user_chef_hank',
    chefName: 'Chef Hank Dawson',
    chefAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Championship Pitmaster',
    title: 'Texas Slow-Smoked Beef Brisket & Glazed Ribs Pit BBQ Party',
    category: 'Live BBQ',
    cuisine: 'American Smokehouse',
    pricePerPortion: 24,
    minPortions: 6,
    deliveryTime: '24 hours notice',
    rating: 5.0,
    reviewsCount: 78,
    image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=800&q=80',
    description: '14-hour oak-smoked prime beef brisket with deep peppery bark, melting intramuscular fat, honey-bourbon glazed ribs, tangy coleslaw, and jalapeño cheddar cornbread.',
    ingredientsIncluded: ['Prime Beef Brisket', 'Hickory & Oak Smoke Wood', 'Signature Spice Rub', 'Buttermilk Cornbread', 'Apple Cider Glaze'],
    chefBio: 'Award-winning barbecue pitmaster bringing authentic Southern offset smoker craft to your event.'
  },
  {
    id: 'gig_12',
    chefId: 'user_chef_emir',
    chefName: 'Chef Emir Yilmaz',
    chefAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Anatolian Grill Master',
    title: 'Turkish Charcoal Adana Kebabs, Shish Tawook & Grilled Mezze',
    category: 'Live BBQ',
    cuisine: 'Turkish / Anatolian',
    pricePerPortion: 20,
    minPortions: 4,
    deliveryTime: '4 hours notice',
    rating: 4.9,
    reviewsCount: 53,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    description: 'Hand-minced lamb Adana skewers seasoned with Urfa peppers, marinated sumac chicken shish, roasted tomatoes, lavash flatbread, and smoked eggplant babaganoush.',
    ingredientsIncluded: ['Hand-Minced Lamb Skewers', 'Sumac & Urfa Biber', 'Fresh Baked Lavash', 'Charred Peppers & Tomatoes', 'Eggplant Dip'],
    chefBio: 'Istanbul-trained grill artisan dedicated to the craft of natural lump wood charcoal grilling.'
  },

  // 5. Bakery & Dessert
  {
    id: 'gig_13',
    chefId: 'user_chef_10',
    chefName: 'Chef Lucas Mercier',
    chefAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Master French Baker',
    title: 'Fresh Buttery French Croissants, Brioche & Pain au Chocolat Box',
    category: 'Bakery & Dessert',
    cuisine: 'French Viennoiserie',
    pricePerPortion: 12,
    minPortions: 4,
    deliveryTime: 'Early morning delivery',
    rating: 5.0,
    reviewsCount: 96,
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    description: 'Golden honeycomb laminated 84% butter pastry baked to crisp perfection. Box includes butter croissants, Belgian chocolate pain au chocolat, and fluffy pearl sugar brioche.',
    ingredientsIncluded: ['French Charentes Butter', 'T55 Wheat Flour', 'Belgian Dark Chocolate', 'Wild Blossom Honey'],
    chefBio: 'Pastry chef passionate about traditional 72-hour slow cold fermentation and artisan lamination.'
  },
  {
    id: 'gig_14',
    chefId: 'user_chef_12',
    chefName: 'Chef Nadeem Akhtar',
    chefAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Royal Confectioner',
    title: 'Royal Shahi Tukda, Badam Saffron Kheer & Traditional Mithai Table',
    category: 'Bakery & Dessert',
    cuisine: 'Pakistani / Mughlai Sweets',
    pricePerPortion: 15,
    minPortions: 4,
    deliveryTime: '1 day prep',
    rating: 4.8,
    reviewsCount: 47,
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
    description: 'Exquisite royal dessert spread: rich saffron rabri shahi tukda garnished with pure silver vark and crushed pistachios, paired with clay-pot matka kheer.',
    ingredientsIncluded: ['Pure Full-Fat Buffalo Milk', 'Saffron (Kesar)', 'Iranian Pistachios & Almonds', 'Desi Ghee Brioche'],
    chefBio: 'Master halwai carrying forward 3 generations of heritage sweet-making and confectionery.'
  },
  {
    id: 'gig_15',
    chefId: 'user_chef_amelie',
    chefName: 'Chef Amelie Rose',
    chefAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    chefBadge: 'Artisan Chocolatier',
    title: 'Belgian Dark Chocolate Mousse Cake & Pastel French Macarons Set',
    category: 'Bakery & Dessert',
    cuisine: 'European Patisserie',
    pricePerPortion: 22,
    minPortions: 2,
    deliveryTime: 'Same day (4 hours)',
    rating: 5.0,
    reviewsCount: 63,
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80',
    description: 'Decadent 70% Callebaut dark chocolate mirror-glazed entremet cake with crispy praline crunch base, accompanied by a dozen assorted pistachio and raspberry macarons.',
    ingredientsIncluded: ['Callebaut 70% Dark Chocolate', 'Almond Flour Macarons', 'Praline Feuilletine', 'Organic Madagascar Vanilla'],
    chefBio: 'Award-winning Parisian patisserie graduate crafting luxury dessert experiences for celebrations.'
  }
];


function ensureDb() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      users: [
        {
          id: 'user_chef_demo',
          name: 'Chef Rahool',
          email: 'chef@ingredo.ai',
          password: DEMO_USER_HASH,
          createdAt: new Date().toISOString(),
          preferences: {
            dietary: ['Halal'],
            skillLevel: 'Intermediate',
            allergies: []
          }
        }
      ],
      pantries: {
        'user_chef_demo': [
          { id: 'p_1', name: 'Chicken', category: 'Meat & Poultry', quantity: 800, unit: 'g', expiryDate: '2026-09-12', addedAt: new Date().toISOString() },
          { id: 'p_2', name: 'Tomatoes', category: 'Vegetables', quantity: 6, unit: 'pcs', expiryDate: '2026-09-09', addedAt: new Date().toISOString() },
          { id: 'p_3', name: 'Garlic', category: 'Spices & Herbs', quantity: 10, unit: 'cloves', expiryDate: '2026-09-25', addedAt: new Date().toISOString() },
          { id: 'p_4', name: 'Eggs', category: 'Dairy', quantity: 6, unit: 'pcs', expiryDate: '2026-09-14', addedAt: new Date().toISOString() },
          { id: 'p_5', name: 'Basmati Rice', category: 'Grains & Staples', quantity: 1, unit: 'kg', expiryDate: '2027-01-01', addedAt: new Date().toISOString() },
          { id: 'p_6', name: 'Cooking Oil', category: 'Sauces & Oils', quantity: 1, unit: 'L', expiryDate: '2026-12-30', addedAt: new Date().toISOString() }
        ]
      },
      recipes: INITIAL_RECIPES,
      mealPlans: {
        'user_chef_demo': {
          Monday: { breakfast: 'Cheesy Stuffed Omelette', lunch: 'Quick Veggie Egg Fried Rice', dinner: 'Traditional Chicken Karahi' },
          Tuesday: { breakfast: 'Greek Yogurt Bowl', lunch: 'Mediterranean Herb Grilled Chicken Salad', dinner: 'Creamy Garlic Butter Chicken Alfredo' },
          Wednesday: { breakfast: 'Scrambled Eggs with Toast', lunch: 'Comforting Daal Chawal', dinner: 'Aromatic Chicken Biryani' },
          Thursday: { breakfast: 'Cheesy Stuffed Omelette', lunch: 'Chicken Karahi Leftover', dinner: 'Quick Veggie Egg Fried Rice' },
          Friday: { breakfast: 'Pancakes', lunch: 'Aromatic Chicken Biryani', dinner: 'Mediterranean Herb Grilled Chicken Salad' },
          Saturday: { breakfast: 'French Toast', lunch: 'Creamy Garlic Butter Chicken Alfredo', dinner: 'Homemade Chicken Burgers' },
          Sunday: { breakfast: 'Halwa Puri Feast', lunch: 'Traditional Chicken Karahi', dinner: 'Light Lentil Soup' }
        }
      },
      groceries: {
        'user_chef_demo': [
          { id: 'g_1', name: 'Fresh Coriander / Cilantro', category: 'Vegetables', amount: '1 bunch', checked: false },
          { id: 'g_2', name: 'Heavy Cream', category: 'Dairy', amount: '250 ml', checked: true },
          { id: 'g_3', name: 'Parmesan Cheese', category: 'Dairy', amount: '100 g', checked: false },
          { id: 'g_4', name: 'Black Peppercorns', category: 'Spices & Herbs', amount: '50 g', checked: false }
        ]
      },
      favorites: {
        'user_chef_demo': ['rec_1', 'rec_3']
      },
      gigs: INITIAL_GIGS,
      orders: [
        {
          id: 'ord_1',
          gigId: 'gig_1',
          gigTitle: 'Authentic Hyderabadi Dum Biryani with raita & salad',
          buyerId: 'user_guest_1',
          buyerName: 'Zainab Fatima',
          chefId: 'user_chef_demo',
          chefName: 'Chef Rahool Khan',
          portions: 6,
          pricePerPortion: 12,
          totalPrice: 72,
          status: 'Cooking in Kitchen',
          notes: 'Please make it medium spice, extra mint raita.',
          date: '2026-09-05T14:30:00Z',
          createdAt: new Date().toISOString()
        }
      ],
      marketplaceMessages: {
        'gig_1_user_guest_1': [
          { sender: 'buyer', name: 'Zainab Fatima', text: 'Salam Chef Rahool! Can you make the biryani with less chili for kids?', time: '12:10 PM' },
          { sender: 'chef', name: 'Chef Rahool Khan', text: 'Walaikum Assalam Zainab! Absolutely, I will use Kashmiri mirch for rich aroma and color without harsh heat.', time: '12:12 PM' }
        ]
      }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

export function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (!data.otps) data.otps = [];
    if (!data.chatHistories) data.chatHistories = {};
    if (!data.aiMemories) data.aiMemories = {};
    return data;
  } catch (err) {
    console.error('Error reading DB:', err);
    return { users: [], pantries: {}, recipes: INITIAL_RECIPES, mealPlans: {}, groceries: {}, favorites: {}, otps: [], chatHistories: {}, aiMemories: {} };
  }
}

export function writeDb(data) {
  try {
    if (!data.otps) data.otps = [];
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing DB:', err);
    return false;
  }
}

// OTP Database Helpers
export function saveOtpRecord({ email, phone, otpHash, type = 'registration', expiresAt }) {
  const db = readDb();
  // Invalidate any existing active OTP for this identifier and type
  db.otps = db.otps.map(o => {
    const emailMatch = email && o.email && o.email.toLowerCase() === email.toLowerCase();
    const phoneMatch = phone && o.phone && o.phone === phone;
    if ((emailMatch || phoneMatch) && o.type === type && !o.consumed) {
      return { ...o, consumed: true, invalidatedAt: new Date().toISOString() };
    }
    return o;
  });

  const newOtp = {
    id: 'otp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    email: email ? email.toLowerCase().trim() : null,
    phone: phone ? phone.trim() : null,
    otpHash,
    type,
    createdAt: new Date().toISOString(),
    createdTimestamp: Date.now(),
    expiresAt,
    consumed: false
  };

  db.otps.push(newOtp);
  writeDb(db);
  return newOtp;
}

export function getLatestOtp({ email, phone, type }) {
  const db = readDb();
  const now = Date.now();
  const matching = db.otps.filter(o => {
    if (o.consumed) return false;
    if (o.expiresAt && o.expiresAt < now) return false;
    if (type && o.type !== type) return false;
    const emailMatch = email && o.email && o.email.toLowerCase() === email.toLowerCase();
    const phoneMatch = phone && o.phone && o.phone === phone;
    return emailMatch || phoneMatch;
  });

  if (matching.length === 0) return null;
  // Return the most recently created
  return matching.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0))[0];
}

export function markOtpConsumed(id) {
  const db = readDb();
  const index = db.otps.findIndex(o => o.id === id);
  if (index !== -1) {
    db.otps[index].consumed = true;
    db.otps[index].consumedAt = new Date().toISOString();
    writeDb(db);
    return true;
  }
  return false;
}

export function cleanupExpiredOtps() {
  const db = readDb();
  const now = Date.now();
  const initialCount = db.otps.length;
  db.otps = db.otps.filter(o => !o.consumed && o.expiresAt > now);
  if (db.otps.length !== initialCount) {
    writeDb(db);
  }
}

// ==========================================
// Chat History Database Helpers
// ==========================================
export function getChatHistory(userId = 'default_user') {
  const db = readDb();
  if (!db.chatHistories) db.chatHistories = {};
  return db.chatHistories[userId] || [];
}

export function saveChatHistory(userId = 'default_user', messages = []) {
  const db = readDb();
  if (!db.chatHistories) db.chatHistories = {};
  // Keep last 100 messages max to prevent unbounded file size growth
  db.chatHistories[userId] = (messages || []).slice(-100);
  writeDb(db);
  return db.chatHistories[userId];
}

export function clearChatHistory(userId = 'default_user') {
  const db = readDb();
  if (!db.chatHistories) db.chatHistories = {};
  db.chatHistories[userId] = [];
  writeDb(db);
  return true;
}

// ==========================================
// AI Model Long-Term Culinary Memory Helpers
// ==========================================
export function getUserMemory(userId = 'default_user') {
  const db = readDb();
  if (!db.aiMemories) db.aiMemories = {};
  return db.aiMemories[userId] || [];
}

export function saveUserMemory(userId = 'default_user', memories = []) {
  const db = readDb();
  if (!db.aiMemories) db.aiMemories = {};
  db.aiMemories[userId] = memories || [];
  writeDb(db);
  return db.aiMemories[userId];
}

export function addUserMemoryItem(userId = 'default_user', memoryItem) {
  const db = readDb();
  if (!db.aiMemories) db.aiMemories = {};
  if (!db.aiMemories[userId]) db.aiMemories[userId] = [];

  const textToCheck = (memoryItem.fact || '').toLowerCase().trim();
  const existingIndex = db.aiMemories[userId].findIndex(
    m => (m.fact || '').toLowerCase().trim() === textToCheck
  );

  if (existingIndex >= 0) {
    db.aiMemories[userId][existingIndex] = {
      ...db.aiMemories[userId][existingIndex],
      ...memoryItem,
      updatedAt: new Date().toISOString()
    };
  } else {
    db.aiMemories[userId].push({
      id: 'mem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      category: memoryItem.category || 'General',
      fact: memoryItem.fact.trim(),
      createdAt: new Date().toISOString()
    });
  }
  writeDb(db);
  return db.aiMemories[userId];
}

export function deleteUserMemoryItem(userId = 'default_user', memoryId) {
  const db = readDb();
  if (!db.aiMemories) db.aiMemories = {};
  if (!db.aiMemories[userId]) db.aiMemories[userId] = [];
  db.aiMemories[userId] = db.aiMemories[userId].filter(m => m.id !== memoryId);
  writeDb(db);
  return db.aiMemories[userId];
}

