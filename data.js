/* FamilyApp PWA v3.1.0 — Data Store, Defaults, Weather & Sync Layer */
(function (global) {
  const STORAGE_KEY = 'familyapp_pwa_data_v310';

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 9);
  }

  function todayKey() {
    const d = new Date();
    return formatDateKey(d);
  }

  function formatDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = (key || todayKey()).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function addDays(key, delta) {
    const d = parseDateKey(key);
    d.setDate(d.getDate() + delta);
    return formatDateKey(d);
  }

  function isoDayOfWeek(key) {
    // 1 = Mon .. 7 = Sun
    const day = parseDateKey(key).getDay();
    return day === 0 ? 7 : day;
  }

  function currentYear() {
    return new Date().getFullYear();
  }

  function defaultWeekdayTasks() {
    return [
      { id: 'wd1', name: 'Use washroom & wash hands', minutes: 4, emoji: '🚽', timed: true },
      { id: 'wd2', name: 'Brush teeth', minutes: 2, emoji: '🪥', timed: true },
      { id: 'wd3', name: 'Get dressed', minutes: 10, emoji: '👕', timed: true },
      { id: 'wd4', name: 'Eat breakfast & drink water', minutes: 15, emoji: '🥞', timed: true },
      { id: 'wd5', name: 'Pack school bag', minutes: 5, emoji: '🎒', timed: true },
      { id: 'wd6', name: 'Shoes and coat', minutes: 5, emoji: '👟', timed: true }
    ];
  }

  function defaultWeekendTasks() {
    return [
      { id: 'wk1', name: 'Use washroom & brush teeth', minutes: 5, emoji: '🪥', timed: false },
      { id: 'wk2', name: 'Get dressed', minutes: 10, emoji: '👕', timed: false },
      { id: 'wk3', name: 'Eat breakfast', minutes: 15, emoji: '🥞', timed: false },
      { id: 'wk4', name: 'Tidy your room', minutes: 10, emoji: '🧸', timed: false }
    ];
  }

  function defaultEveningTasks() {
    return [
      { id: 'ev1', name: 'Homework & reading time', minutes: 15, emoji: '📚', timed: false },
      { id: 'ev2', name: 'Pack school bag for tomorrow', minutes: 5, emoji: '🎒', timed: false },
      { id: 'ev3', name: "Lay out tomorrow's clothes", minutes: 5, emoji: '👕', timed: false },
      { id: 'ev4', name: 'Brush teeth & wash up', minutes: 4, emoji: '🪥', timed: false },
      { id: 'ev5', name: 'Story time & bedtime', minutes: 15, emoji: '🌙', timed: false }
    ];
  }

  function defaultActivityClasses() {
    return [
      { id: 'ac_school_pe', name: 'School PE / Sports Uniform', icon: '🏫', category: 'school', daysOfWeek: [2, 5], startTime: '07:45', durationMinutes: 45, location: 'School', notes: 'Wear PE uniform before leaving for school', isOneTime: false, appointmentDate: '', assignedTo: 'Child 1' },
      { id: 'ac_school_lib', name: 'Library Book & Homework Folder', icon: '📚', category: 'school', daysOfWeek: [1, 4], startTime: '07:45', durationMinutes: 30, location: 'School Library', notes: 'Pack library book in school bag', isOneTime: false, appointmentDate: '', assignedTo: 'Child 1' },
      { id: 'ac_tkd', name: 'Sports / Martial Arts Class', icon: '🥋', category: 'activity', daysOfWeek: [2, 4, 6], startTime: '17:00', durationMinutes: 60, location: 'Sports Club', notes: 'Uniform, water bottle', isOneTime: false, appointmentDate: '', assignedTo: 'Child 1' },
      { id: 'ac_swim', name: 'Swimming', icon: '🏊', category: 'activity', daysOfWeek: [3, 7], startTime: '16:30', durationMinutes: 45, location: 'Aquatic Center', notes: 'Swimsuit, goggles, towel', isOneTime: false, appointmentDate: '', assignedTo: 'Child 1' }
    ];
  }

  function defaultParentChoreCatalog() {
    return [
      // 1. Meals & Kitchen
      { id: 'ch_breakfast', name: 'Cook Breakfast', emoji: '🍳', category: 'Meals & Kitchen', points: 4.0 },
      { id: 'ch_lunch', name: 'Cook Lunch / Pack Lunchboxes', emoji: '🥗', category: 'Meals & Kitchen', points: 5.0 },
      { id: 'ch_dinner', name: 'Cook Dinner', emoji: '🍲', category: 'Meals & Kitchen', points: 6.0 },
      { id: 'ch_tea', name: 'Make Tea / Coffee', emoji: '☕', category: 'Meals & Kitchen', points: 2.0 },
      { id: 'ch_meal_prep', name: 'Chop Veggies / Knead Dough / Meal Prep', emoji: '🔪', category: 'Meals & Kitchen', points: 3.0 },
      { id: 'ch_kids_snacks', name: 'Prepare Kids Snacks / Fruit & Milk', emoji: '🍎', category: 'Meals & Kitchen', points: 2.0 },
      { id: 'ch_dishwasher_load', name: 'Load & Run Dishwasher', emoji: '🍽️', category: 'Meals & Kitchen', points: 3.0 },
      { id: 'ch_dishwasher_unload', name: 'Unload Dishwasher & Put Dishes Away', emoji: '🥣', category: 'Meals & Kitchen', points: 3.0 },
      { id: 'ch_hand_dishes', name: 'Hand-Wash Pots, Pans & Utensils', emoji: '🧽', category: 'Meals & Kitchen', points: 4.0 },
      { id: 'ch_kitchen_clean', name: 'Wipe Kitchen Counters, Stove & Dining Table', emoji: '✨', category: 'Meals & Kitchen', points: 3.0 },
      { id: 'ch_fridge_clean', name: 'Clean Fridge & Organize Pantry', emoji: '🧊', category: 'Meals & Kitchen', points: 4.0 },

      // 2. Clothes & Laundry
      { id: 'ch_clothes_wash', name: 'Clothes: Load & Run Washing Machine', emoji: '🧺', category: 'Clothes & Laundry', points: 3.0 },
      { id: 'ch_clothes_dry', name: 'Clothes: Hang / Dry Laundry', emoji: '👕', category: 'Clothes & Laundry', points: 3.0 },
      { id: 'ch_clothes_sort', name: 'Clothes: Sort, Fold & Put Away Post-Washing', emoji: '🧦', category: 'Clothes & Laundry', points: 5.0 },
      { id: 'ch_clothes_iron', name: 'Clothes: Iron School & Work Outfits', emoji: '♨️', category: 'Clothes & Laundry', points: 4.0 },
      { id: 'ch_bedsheets', name: 'Change Bedsheets & Towels', emoji: '🛏️', category: 'Clothes & Laundry', points: 4.0 },

      // 3. Cleaning & Home
      { id: 'ch_vacuum', name: 'Vacuum Floors & Carpets', emoji: '🧹', category: 'Cleaning & Home', points: 5.0 },
      { id: 'ch_mop', name: 'Mop Floors', emoji: '🪣', category: 'Cleaning & Home', points: 5.0 },
      { id: 'ch_bathroom', name: 'Clean Bathrooms & Toilets', emoji: '🚽', category: 'Cleaning & Home', points: 6.0 },
      { id: 'ch_tidy_living', name: 'Tidy Living Room & Kids Toys', emoji: '🧸', category: 'Cleaning & Home', points: 3.0 },
      { id: 'ch_trash', name: 'Take Out Trash & Recycling', emoji: '🗑️', category: 'Cleaning & Home', points: 2.0 },
      { id: 'ch_dusting', name: 'Dusting Furniture & Wiping Windows', emoji: '🪟', category: 'Cleaning & Home', points: 4.0 },

      // 4. Kids & School
      { id: 'ch_kids_morning', name: 'Get Kids Ready for School (Morning Routine)', emoji: '🌅', category: 'Kids & School', points: 5.0 },
      { id: 'ch_kids_drop', name: 'Drop Kids to School', emoji: '🚗', category: 'Kids & School', points: 4.0 },
      { id: 'ch_kids_pickup', name: 'Pick Up Kids from School / After-School', emoji: '🏫', category: 'Kids & School', points: 4.0 },
      { id: 'ch_kids_extra', name: 'Take Kids to Extra Activities (Sports / Classes)', emoji: '🥋', category: 'Kids & School', points: 6.0 },
      { id: 'ch_kids_homework', name: 'Help Kids with Homework & Reading', emoji: '📚', category: 'Kids & School', points: 5.0 },
      { id: 'ch_kids_bedtime', name: 'Kids Bath, Story & Bedtime Routine', emoji: '🌙', category: 'Kids & School', points: 5.0 },
      { id: 'ch_kids_park', name: 'Take Kids Out to Park / Playground', emoji: '🛝', category: 'Kids & School', points: 4.0 },
      { id: 'ch_kids_doctor', name: 'Take Kids to Doctor / Dentist Visit', emoji: '🏥', category: 'Kids & School', points: 5.0 },

      // 5. Grocery & Errands
      { id: 'ch_grocery_big', name: 'Grocery Shopping (Weekly Store Run)', emoji: '🛒', category: 'Grocery & Errands', points: 6.0 },
      { id: 'ch_grocery_quick', name: 'Quick Grocery / Milk & Bread Run', emoji: '🥛', category: 'Grocery & Errands', points: 2.0 },
      { id: 'ch_grocery_unpack', name: 'Unpack & Organize Groceries', emoji: '🛍️', category: 'Grocery & Errands', points: 2.0 },
      { id: 'ch_bills_admin', name: 'Pay Bills / Family & School Admin', emoji: '📋', category: 'Grocery & Errands', points: 3.0 },
      { id: 'ch_car_errands', name: 'Car Wash / Fuel / Maintenance', emoji: '🚙', category: 'Grocery & Errands', points: 4.0 }
    ];
  }

  function defaultGroceryItems() {
    return [
      { id: 'gr_milk', name: 'Milk', emoji: '🥛', category: 'Dairy & Eggs', quantity: '2L', storeName: 'Supermarket', inBuyList: true, isBought: false },
      { id: 'gr_yogurt', name: 'Natural Yogurt / Curd', emoji: '🥣', category: 'Dairy & Eggs', quantity: '1 kg', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_paneer', name: 'Cottage Cheese / Paneer', emoji: '🧀', category: 'Dairy & Eggs', quantity: '2 packs', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_ghee', name: 'Clarified Butter / Ghee', emoji: '🍯', category: 'Dairy & Eggs', quantity: '500g', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_butter', name: 'Butter', emoji: '🧈', category: 'Dairy & Eggs', quantity: '500g', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_eggs', name: 'Eggs (12-pack)', emoji: '🥚', category: 'Dairy & Eggs', quantity: '12 pack', storeName: 'Supermarket', inBuyList: true, isBought: false },
      { id: 'gr_cheese', name: 'Cheese (Sliced / Grated)', emoji: '🧀', category: 'Dairy & Eggs', quantity: '500g', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_flour', name: 'Whole Wheat Flour / Atta', emoji: '🫓', category: 'Pantry & Grains', quantity: '5 kg', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_rice', name: 'Basmati / Long-Grain Rice', emoji: '🍚', category: 'Pantry & Grains', quantity: '5 kg', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_lentils', name: 'Lentils / Dal (Yellow & Red)', emoji: '🍲', category: 'Pantry & Grains', quantity: '1 kg', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_chickpeas', name: 'Chickpeas & Kidney Beans', emoji: '🫘', category: 'Pantry & Grains', quantity: '1 kg', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_oil', name: 'Cooking Oil / Olive Oil', emoji: '🫗', category: 'Pantry & Grains', quantity: '2L', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_tea_coffee', name: 'Tea Leaves & Coffee', emoji: '☕', category: 'Pantry & Grains', quantity: '1 pack', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_spices', name: 'Everyday Spices & Seasoning', emoji: '🌶️', category: 'Spices & Herbs', quantity: '1 set', storeName: 'Specialty Store', inBuyList: false, isBought: false },
      { id: 'gr_salt_sugar', name: 'Salt & Sugar', emoji: '🧂', category: 'Spices & Herbs', quantity: '1 kg', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_herbs', name: 'Fresh Coriander / Cilantro & Mint', emoji: '🌿', category: 'Produce & Fruit', quantity: '2 bunches', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_ginger_garlic', name: 'Fresh Ginger & Garlic', emoji: '🧄', category: 'Produce & Fruit', quantity: '250g', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_potatoes', name: 'Potatoes & Onions', emoji: '🥔', category: 'Produce & Fruit', quantity: '2 kg', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_tomatoes', name: 'Tomatoes & Cucumber', emoji: '🍅', category: 'Produce & Fruit', quantity: '1 kg', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_broccoli', name: 'Cauliflower, Broccoli & Bell Peppers', emoji: '🥦', category: 'Produce & Fruit', quantity: '1', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_spinach', name: 'Fresh Spinach & Carrots', emoji: '🥬', category: 'Produce & Fruit', quantity: '1 bag', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_bananas', name: 'Bananas', emoji: '🍌', category: 'Produce & Fruit', quantity: '6 pcs', storeName: 'Fresh Market', inBuyList: true, isBought: false },
      { id: 'gr_apples', name: 'Apples, Pears & Oranges', emoji: '🍎', category: 'Produce & Fruit', quantity: '1 kg', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_berries', name: 'Berries & Grapes', emoji: '🫐', category: 'Produce & Fruit', quantity: '1 box', storeName: 'Fresh Market', inBuyList: false, isBought: false },
      { id: 'gr_bread', name: 'Wholegrain Bread', emoji: '🍞', category: 'Bakery & Breakfast', quantity: '1 loaf', storeName: 'Supermarket', inBuyList: true, isBought: false },
      { id: 'gr_oats', name: 'Oats & Breakfast Cereal', emoji: '🌾', category: 'Bakery & Breakfast', quantity: '1 pack', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_wraps', name: 'Tortilla Wraps & Salsa', emoji: '🌮', category: 'Bakery & Breakfast', quantity: '1 set', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_pasta', name: 'Pasta, Noodles & Tomato Sauce', emoji: '🍝', category: 'Bakery & Breakfast', quantity: '2 packs', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_nuts', name: 'Almonds, Cashews & Raisins', emoji: '🥜', category: 'Bakery & Breakfast', quantity: '500g', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_frozen_peas', name: 'Frozen Green Peas & Sweet Corn', emoji: '🫛', category: 'Frozen & Ready', quantity: '1 kg', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_paper', name: 'Kitchen & Toilet Paper', emoji: '🧻', category: 'Household & Kids', quantity: '1 pack', storeName: 'Supermarket', inBuyList: false, isBought: false },
      { id: 'gr_dish_laundry', name: 'Dish Soap, Dishwasher Tabs & Laundry Detergent', emoji: '🫧', category: 'Household & Kids', quantity: '1', storeName: 'Supermarket', inBuyList: false, isBought: false }
    ];
  }

  function defaultRewardShopItems() {
    return [
      { id: 'rw_movie', title: 'Family Movie Night', emoji: '🎬', pointsCost: 30 },
      { id: 'rw_game', title: 'Extra Play / Game Time', emoji: '🎮', pointsCost: 40 },
      { id: 'rw_treat', title: 'Special Treat / Outing', emoji: '🍦', pointsCost: 50 },
      { id: 'rw_book', title: 'New Book or Craft Kit', emoji: '📚', pointsCost: 75 },
      { id: 'rw_toy', title: 'Big Wish-List Gift', emoji: '🎁', pointsCost: 100 }
    ];
  }

  function defaultDiaryQuestions() {
    return [
      'What was the best part of school today?',
      'What did you learn today?',
      'Who did you play with?',
      'Was anything hard or not nice today?'
    ];
  }

  function defaultWeeklyMealPlan() {
    return [
      { isoDay: 1, day: 'Monday', breakfast: 'Oats & Fruit', lunch: 'Rice, Lentils & Veggies', dinner: 'Flatbread & Curry', ingredients: ['Oats', 'Rice', 'Lentils'] },
      { isoDay: 2, day: 'Tuesday', breakfast: 'Eggs & Toast', lunch: 'Pasta & Salad', dinner: 'Cottage Cheese & Rice', ingredients: ['Eggs', 'Wholegrain Bread', 'Pasta'] },
      { isoDay: 3, day: 'Wednesday', breakfast: 'Yogurt & Berries', lunch: 'Wraps & Veggies', dinner: 'Chickpea Curry & Rice', ingredients: ['Yogurt', 'Berries', 'Chickpeas'] },
      { isoDay: 4, day: 'Thursday', breakfast: 'Porridge & Banana', lunch: 'Beans & Rice', dinner: 'Mixed Veggies & Flatbread', ingredients: ['Bananas', 'Potatoes', 'Whole Wheat Flour'] },
      { isoDay: 5, day: 'Friday', breakfast: 'Toast & Milk', lunch: 'Veggie Bowl', dinner: 'Family Taco / Pizza Night', ingredients: ['Milk', 'Tortilla Wraps', 'Cheese'] },
      { isoDay: 6, day: 'Saturday', breakfast: 'Pancakes', lunch: 'Warm Soup & Bread', dinner: 'Special Family Dinner', ingredients: ['Butter', 'Tomatoes', 'Cottage Cheese'] },
      { isoDay: 7, day: 'Sunday', breakfast: 'Weekend Brunch', lunch: 'Comfort Bowl', dinner: 'Light Dinner & Salad', ingredients: ['Eggs', 'Spinach', 'Tomatoes'] }
    ];
  }

  function defaultSchoolHub() {
    return {
      pickups: [
        { isoDay: 1, day: 'Mon', time: '16:00', by: 'Dad', note: '' },
        { isoDay: 2, day: 'Tue', time: '16:00', by: 'Mom', note: '' },
        { isoDay: 3, day: 'Wed', time: '16:00', by: 'Dad', note: '' },
        { isoDay: 4, day: 'Thu', time: '16:00', by: 'Mom', note: '' },
        { isoDay: 5, day: 'Fri', time: '15:30', by: 'Dad', note: '' }
      ],
      excursionItems: ['Packed Lunch & Snacks', 'Filled Water Bottle', 'Weather Jacket / Rain Gear', 'Sitting Mat', 'Comfortable Shoes', 'Tissue Pack'],
      checkedExcursion: []
    };
  }

  function defaultPackingChecklists() {
    return [
      { id: 'pk_vac', title: 'Vacation / Flight Trip', emoji: '✈️', items: ['IDs / Passports & Tickets', 'Phone Chargers & Power Bank', 'Medications & First-Aid Kit', 'Kids Clothes', 'Parents Clothes', 'Toiletries & Toothbrushes', 'Travel Snacks & Books'], checked: [] },
      { id: 'pk_wknd', title: 'Weekend Getaway', emoji: '🏕️', items: ['Warm Layers & Rain Jackets', 'Walking Shoes', 'Towels & Toiletries', 'Water Bottles & Snacks', 'Board Games & Chargers'], checked: [] },
      { id: 'pk_sport', title: 'Sports & Pool Bag', emoji: '🏊', items: ['Swimsuit / Uniform', 'Goggles & Cap', 'Towel & Flip-Flops', 'Dry Change of Clothes', 'Water Bottle & Fruit'], checked: [] }
    ];
  }

  function defaultData() {
    const yr = currentYear();
    return {
      version: '3.2.0',
      theme: 'sunshine', // sunshine, ocean, forest, dark
      fontScale: 1.0,
      weatherCity: 'Local',
      weatherLat: null,
      weatherLon: null,
      parentsPin: '1234',
      cloudLinks: {
        googleDriveUrl: '',
        oneDriveUrl: '',
        googleClientId: '',
        lastSyncedAt: 0
      },
      parentSync: {
        parent1Name: 'Dad',
        parent2Name: 'Mom',
        parent1BirthYear: 1988,
        parent2BirthYear: 1990,
        parent1Photo: '',
        parent2Photo: '',
        activeParentKey: 'p1' // 'p1' or 'p2'
      },
      selectedChildId: 'kid_default',
      children: [
        {
          id: 'kid_default',
          name: 'Child 1',
          birthYear: yr - 7,
          avatarEmoji: '👦',
          photo: '',
          weekdayWake: '07:00',
          weekdayLeave: '08:00',
          weekendWake: '08:00',
          eveningBedtime: '20:30',
          weekdayTasks: defaultWeekdayTasks(),
          weekendTasks: defaultWeekendTasks(),
          eveningTasks: defaultEveningTasks(),
          eveningDoneIds: [],
          eveningDateKey: '',
          days: {}, // { 'YYYY-MM-DD': { points: 10, completed: true, approved: false } }
          pointsBalance: 25,
          selectedRewardGoalId: 'rw_movie',
          redeems: [],
          healthRecords: [],
          dailyHealth: { dateKey: todayKey(), water: 0, washroom: 0, potty: 0, sleep: 9.5, fruits: 0, activeMin: 30, mood: '😊' },
          diaryEntries: []
        }
      ],
      scheduleItems: defaultActivityClasses(),
      savedEventTitles: ['School Celebration', 'Sports Club', 'Swimming Class', 'Parent-Teacher Meeting', 'Doctor / Clinic Visit', 'Birthday Party'],
      rewardShopItems: defaultRewardShopItems(),
      weeklyMealPlan: defaultWeeklyMealPlan(),
      schoolHub: defaultSchoolHub(),
      packingChecklists: defaultPackingChecklists(),
      groceryItems: defaultGroceryItems(),
      parentChoreCatalog: defaultParentChoreCatalog(),
      parentChoreLogs: [],
      parent1Health: {
        daily: { dateKey: todayKey(), water: 0, sleep: 7.5, activeMin: 30, mood: '😊' },
        records: []
      },
      parent2Health: {
        daily: { dateKey: todayKey(), water: 0, sleep: 7.5, activeMin: 30, mood: '😊' },
        records: []
      },
      menstrualConfig: {
        lastPeriodStartDate: '',
        averageCycleLengthDays: 28,
        averagePeriodLengthDays: 5,
        dayLogs: []
      },
      updatedAt: Date.now()
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      const def = defaultData();
      // Merge defaults gently so new fields are always present
      const merged = Object.assign({}, def, parsed);
      merged.cloudLinks = Object.assign({}, def.cloudLinks, parsed.cloudLinks || {});
      merged.parentSync = Object.assign({}, def.parentSync, parsed.parentSync || {});
      merged.menstrualConfig = Object.assign({}, def.menstrualConfig, parsed.menstrualConfig || {});
      merged.parent1Health = Object.assign({}, def.parent1Health, parsed.parent1Health || {});
      merged.parent2Health = Object.assign({}, def.parent2Health, parsed.parent2Health || {});
      merged.schoolHub = Object.assign({}, def.schoolHub, parsed.schoolHub || {});
      if (!Array.isArray(merged.weeklyMealPlan) || !merged.weeklyMealPlan.length) merged.weeklyMealPlan = def.weeklyMealPlan;
      if (!Array.isArray(merged.packingChecklists) || !merged.packingChecklists.length) merged.packingChecklists = def.packingChecklists;
      if (!Array.isArray(merged.children) || !merged.children.length) merged.children = def.children;
      merged.children.forEach((c) => {
        if (!c.days) c.days = {};
        if (!c.weekdayWake) c.weekdayWake = '07:00';
        if (!c.weekdayLeave) c.weekdayLeave = '08:00';
        if (!c.weekendWake) c.weekendWake = '08:00';
        if (!c.eveningBedtime) c.eveningBedtime = '20:30';
      });
      if (!Array.isArray(merged.parentChoreCatalog) || !merged.parentChoreCatalog.length) merged.parentChoreCatalog = def.parentChoreCatalog;
      if (!Array.isArray(merged.groceryItems) || !merged.groceryItems.length) merged.groceryItems = def.groceryItems;
      if (!Array.isArray(merged.scheduleItems)) merged.scheduleItems = def.scheduleItems;
      if (!Array.isArray(merged.parentChoreLogs)) merged.parentChoreLogs = [];
      return merged;
    } catch (e) {
      return defaultData();
    }
  }

  function saveData(data) {
    data.updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Storage quota exceeded', e);
    }
  }

  function getActiveChild(data) {
    return data.children.find((c) => c.id === data.selectedChildId) || data.children[0];
  }

  function calcAge(birthYear, fallback = 7) {
    const yr = currentYear();
    if (birthYear && birthYear >= 1920 && birthYear <= yr) return Math.max(1, yr - birthYear);
    return fallback;
  }

  async function fetchWeather(lat, lon, cityLabel) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('weather error');
      const json = await resp.json();
      const temp = Math.round(json.current.temperature_2m);
      const code = json.current.weather_code;
      let emoji = '🌤️', label = 'Fresh';
      if (code === 0) { emoji = '☀️'; label = 'Clear'; }
      else if (code <= 3) { emoji = '⛅'; label = 'Partly Cloudy'; }
      else if (code <= 48) { emoji = '🌫️'; label = 'Foggy'; }
      else if (code <= 67) { emoji = '🌧️'; label = 'Rainy'; }
      else if (code <= 77) { emoji = '❄️'; label = 'Snowy'; }
      else if (code <= 82) { emoji = '🌦️'; label = 'Showers'; }
      else { emoji = '⛈️'; label = 'Stormy'; }

      let advice = '🧥 Wear a light jacket & comfortable shoes!';
      if (temp <= 2) advice = '❄️ Freezing! Wear winter coat, hat & gloves.';
      else if (temp <= 10) advice = '🧥 Cool outside — wear a warm jacket.';
      else if (code >= 51 && code <= 67) advice = '☔ Rain expected — pack a raincoat or umbrella!';
      else if (temp >= 20) advice = '☀️ Warm & sunny — T-shirt & water bottle!';

      return { city: cityLabel || 'Local', temp, emoji, label, advice };
    } catch (e) {
      return { city: cityLabel || 'Local', temp: 12, emoji: '🌤️', label: 'Mild', advice: '🧥 Check the weather before heading out!' };
    }
  }

  function resizeImageToDataUrl(file, maxSize = 256) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function normalizeIncomingBackup(raw) {
    const def = defaultData();
    if (!raw || typeof raw !== 'object') return def;

    // Detect & map Android FamilyApp backup keys cleanly if present
    const out = Object.assign({}, def, raw);

    // Map Android parent chore catalog & logs (pChores / pChoreLogs)
    if (Array.isArray(raw.pChores) && !Array.isArray(raw.parentChoreCatalog)) {
      out.parentChoreCatalog = raw.pChores.map((c) => ({
        id: c.id || uid('ch'),
        name: c.name || 'Chore',
        emoji: c.emoji || '🧹',
        category: c.category || 'Cleaning & Home',
        points: Number(c.points) || 3
      }));
    }
    if (Array.isArray(raw.pChoreLogs) && !Array.isArray(raw.parentChoreLogs)) {
      out.parentChoreLogs = raw.pChoreLogs.map((l) => ({
        id: l.id || uid('cl'),
        choreId: l.choreId || l.id || 'ch',
        choreName: l.choreName || 'Chore',
        choreEmoji: l.choreEmoji || '🧹',
        category: l.category || 'Cleaning & Home',
        dateKey: l.dateKey || todayKey(),
        parentKey: l.parentKey === 'p2' ? 'p2' : 'p1',
        pointsEarned: Number(l.pointsEarned) || 1,
        shareMode: l.shareMode || 'full',
        timestamp: Number(l.timestamp) || Date.now()
      }));
    }
    if (Array.isArray(raw.activityClasses) && !Array.isArray(raw.scheduleItems)) {
      out.scheduleItems = raw.activityClasses;
    }

    // Ensure children array is valid and strip oversized base64 photos (>150KB) so localStorage never hangs
    if (!Array.isArray(out.children) || out.children.length === 0) {
      out.children = def.children;
      if (raw.kidName) out.children[0].name = String(raw.kidName);
      if (raw.kidBirthYear) out.children[0].birthYear = Number(raw.kidBirthYear) || out.children[0].birthYear;
    }
    out.children = out.children.map((c, idx) => {
      const baseChild = def.children[0];
      const photo = (c.photo || c.profilePhotoBase64 || '');
      return Object.assign({}, baseChild, c, {
        id: c.id || (idx === 0 ? 'kid_default' : uid('kid')),
        name: c.name || `Child ${idx + 1}`,
        photo: typeof photo === 'string' && photo.length < 150000 ? photo : '',
        weekdayTasks: Array.isArray(c.weekdayTasks) && c.weekdayTasks.length ? c.weekdayTasks : defaultWeekdayTasks(),
        weekendTasks: Array.isArray(c.weekendTasks) && c.weekendTasks.length ? c.weekendTasks : defaultWeekendTasks(),
        eveningTasks: Array.isArray(c.eveningTasks) && c.eveningTasks.length ? c.eveningTasks : defaultEveningTasks(),
        eveningDoneIds: Array.isArray(c.eveningDoneIds) ? c.eveningDoneIds : [],
        days: (c.days && typeof c.days === 'object') ? c.days : {},
        healthRecords: Array.isArray(c.healthRecords) ? c.healthRecords : [],
        diaryEntries: Array.isArray(c.diaryEntries) ? c.diaryEntries : []
      });
    });

    // Guard required nested objects & arrays
    out.parentSync = Object.assign({}, def.parentSync, out.parentSync || {});
    if (out.parentSync.parent1Photo && out.parentSync.parent1Photo.length > 150000) out.parentSync.parent1Photo = '';
    if (out.parentSync.parent2Photo && out.parentSync.parent2Photo.length > 150000) out.parentSync.parent2Photo = '';
    out.cloudLinks = Object.assign({}, def.cloudLinks, out.cloudLinks || {});
    out.menstrualConfig = Object.assign({}, def.menstrualConfig, out.menstrualConfig || {});
    if (!Array.isArray(out.menstrualConfig.dayLogs)) out.menstrualConfig.dayLogs = [];
    out.parent1Health = Object.assign({}, def.parent1Health, out.parent1Health || {});
    if (!Array.isArray(out.parent1Health.records)) out.parent1Health.records = [];
    out.parent2Health = Object.assign({}, def.parent2Health, out.parent2Health || {});
    if (!Array.isArray(out.parent2Health.records)) out.parent2Health.records = [];
    out.schoolHub = Object.assign({}, def.schoolHub, out.schoolHub || {});
    if (!Array.isArray(out.weeklyMealPlan) || !out.weeklyMealPlan.length) out.weeklyMealPlan = def.weeklyMealPlan;
    if (!Array.isArray(out.packingChecklists) || !out.packingChecklists.length) out.packingChecklists = def.packingChecklists;
    if (!Array.isArray(out.groceryItems) || !out.groceryItems.length) out.groceryItems = def.groceryItems;
    if (!Array.isArray(out.parentChoreCatalog) || !out.parentChoreCatalog.length) out.parentChoreCatalog = def.parentChoreCatalog;
    if (!Array.isArray(out.parentChoreLogs)) out.parentChoreLogs = [];
    if (!Array.isArray(out.scheduleItems)) out.scheduleItems = def.scheduleItems;
    if (!Array.isArray(out.rewardShopItems) || !out.rewardShopItems.length) out.rewardShopItems = def.rewardShopItems;
    return out;
  }

  function mergeBackups(localData, incomingData) {
    const cleanIncoming = normalizeIncomingBackup(incomingData);
    const base = (cleanIncoming.updatedAt || 0) >= (localData.updatedAt || 0)
      ? Object.assign({}, defaultData(), localData, cleanIncoming)
      : Object.assign({}, defaultData(), cleanIncoming, localData);
    // Merge chore logs by id
    const logMap = new Map();
    [...(localData.parentChoreLogs || []), ...(cleanIncoming.parentChoreLogs || [])].forEach((l) => {
      if (l && l.id) logMap.set(l.id, l);
    });
    base.parentChoreLogs = Array.from(logMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    // Merge schedule items by id
    const schedMap = new Map();
    [...(localData.scheduleItems || []), ...(cleanIncoming.scheduleItems || [])].forEach((s) => {
      if (s && s.id) schedMap.set(s.id, s);
    });
    base.scheduleItems = Array.from(schedMap.values());
    // Preserve local cloud links if incoming doesn't have them
    base.cloudLinks = Object.assign({}, defaultData().cloudLinks, cleanIncoming.cloudLinks || {}, localData.cloudLinks || {});
    base.updatedAt = Date.now();
    return normalizeIncomingBackup(base);
  }

  global.FamilyStore = {
    uid,
    todayKey,
    formatDateKey,
    parseDateKey,
    addDays,
    isoDayOfWeek,
    currentYear,
    calcAge,
    defaultData,
    defaultDiaryQuestions,
    defaultWeekdayTasks,
    defaultWeekendTasks,
    defaultEveningTasks,
    loadData,
    saveData,
    mergeBackups,
    getActiveChild,
    fetchWeather,
    resizeImageToDataUrl
  };
})(window);
