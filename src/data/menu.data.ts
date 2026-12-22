import { MenuItem } from "@/types";

type SeedMenuItem = Omit<
  MenuItem,
  "sku" | "foodType" | "availabilityStatus" | "publishStatus" | "createdAt" | "updatedAt"
> &
  Partial<
    Pick<
      MenuItem,
      "sku" | "foodType" | "availabilityStatus" | "publishStatus" | "createdAt" | "updatedAt"
    >
  >;

const RAW_MENU_ITEMS: SeedMenuItem[] = [
  // ================= PIZZA =================
  {
    id: "pizza-margherita-burrata",
    name: "Burrata & Basil Margherita",
    slug: "burrata-basil-margherita",
    category: "pizza",
    description:
      "48-hour sourdough crust, San Marzano tomato sauce, torn Pugliese burrata, and sweet basil.",
    longDescription:
      "Fermented for 48 hours and stone-baked at 450°C until airy and blistered. Topped with crushed San Marzano DOP tomatoes, creamy whole burrata, cold-pressed Tuscan olive oil, and flaky sea salt.",
    price: 499,
    image: "/images/hero-pizza.jpg",
    isVeg: true,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 318,
    prepTimeMinutes: 14,
    spiceLevel: "mild",
    ingredients: [
      "48h Sourdough Dough",
      "San Marzano Tomato",
      "Fresh Pugliese Burrata",
      "Sweet Basil",
      "Extra Virgin Olive Oil",
    ],
    sizes: [
      { id: "regular-10", label: 'Regular (10")', priceDelta: 0 },
      { id: "large-13", label: 'Shareable (13")', priceDelta: 160 },
    ],
    addons: [
      { id: "extra-burrata", label: "Extra Creamy Burrata", price: 99 },
      { id: "chili-oil", label: "Calabrian Chili Oil Drizzle", price: 45 },
      { id: "roast-garlic", label: "Confit Garlic Cloves", price: 50 },
    ],
    nutrition: { calories: 680, protein: "26g", carbs: "74g", fat: "28g" },
    available: true,
  },
  {
    id: "pizza-pepperoni-hot-honey",
    name: "Spicy Pepperoni & Hot Honey",
    slug: "spicy-pepperoni-hot-honey",
    category: "pizza",
    description:
      "Crisp cup-and-char pepperoni, fior di latte mozzarella, pickled jalapeños, and wildflower hot honey.",
    longDescription:
      "Sweet heat meets savory crunch. Layered with fior di latte mozzarella, charred artisanal pepperoni cups, fresh oregano, pickled jalapeños, and a generous swirl of chili-infused wildflower honey.",
    price: 549,
    image: "/images/pizza-pepperoni.jpg",
    isVeg: false,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 274,
    prepTimeMinutes: 15,
    spiceLevel: "medium",
    ingredients: [
      "Sourdough Crust",
      "Artisanal Pepperoni",
      "Fior di Latte",
      "Wildflower Hot Honey",
      "Charred Jalapeño",
    ],
    sizes: [
      { id: "regular-10", label: 'Regular (10")', priceDelta: 0 },
      { id: "large-13", label: 'Shareable (13")', priceDelta: 180 },
    ],
    addons: [
      { id: "extra-pepperoni", label: "Double Pepperoni Cups", price: 99 },
      { id: "extra-honey", label: "Side of Hot Honey", price: 45 },
      { id: "parmesan-crust", label: "Parmesan Herb Crust", price: 60 },
    ],
    nutrition: { calories: 790, protein: "34g", carbs: "72g", fat: "38g" },
    available: true,
  },
  {
    id: "pizza-truffle-mushroom",
    name: "Wild Mushroom & Truffle Bianco",
    slug: "wild-mushroom-truffle-bianco",
    category: "pizza",
    description:
      "Roasted cremini & oyster mushrooms, caramelized shallots, melted fontina, and black truffle cream.",
    longDescription:
      "A rich white pie layered with garlic-thyme ricotta, melted Val d'Aosta fontina, slow-roasted wild mushrooms, sweet shallots, and fragrant black truffle aroma.",
    price: 579,
    image: "/images/pizza-truffle.jpg",
    isVeg: true,
    isPopular: false,
    isNew: true,
    rating: 4.8,
    reviewCount: 146,
    prepTimeMinutes: 15,
    spiceLevel: "mild",
    ingredients: [
      "Roasted Cremini",
      "Fontina Cheese",
      "Caramelized Shallots",
      "Fresh Thyme",
      "Black Truffle Cream",
    ],
    sizes: [
      { id: "regular-10", label: 'Regular (10")', priceDelta: 0 },
      { id: "large-13", label: 'Shareable (13")', priceDelta: 180 },
    ],
    addons: [
      { id: "baby-arugula", label: "Fresh Lemon Arugula", price: 55 },
      { id: "truffle-shave", label: "Extra Truffle Drizzle", price: 90 },
    ],
    nutrition: { calories: 720, protein: "24g", carbs: "70g", fat: "34g" },
    available: true,
  },

  // ================= PASTA =================
  {
    id: "pasta-pomodoro-burrata",
    name: "Pomodoro Burrata Rigatoni",
    slug: "pomodoro-burrata-rigatoni",
    category: "pasta",
    description:
      "Bronze-die rigatoni folded in slow-roasted plum tomato sauce, sweet basil, and fresh burrata.",
    longDescription:
      "Al dente artisanal rigatoni tossed in a velvety San Marzano & roasted garlic emulsion, crowned with half a creamy burrata ball and 24-month aged Parmigiano-Reggiano.",
    price: 469,
    image: "/images/hero-pasta.jpg",
    isVeg: true,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 251,
    prepTimeMinutes: 13,
    spiceLevel: "mild",
    ingredients: [
      "Bronze-Die Rigatoni",
      "Roasted Plum Tomato",
      "Pugliese Burrata",
      "24m Parmigiano",
      "Cracked Black Pepper",
    ],
    sizes: [
      { id: "classic-bowl", label: "Classic Bowl", priceDelta: 0 },
      { id: "generous-share", label: "Generous Bowl", priceDelta: 130 },
    ],
    addons: [
      { id: "grilled-chicken", label: "Herb Roasted Chicken", price: 120 },
      { id: "garlic-sourdough", label: "2pc Charred Garlic Bread", price: 85 },
    ],
    nutrition: { calories: 640, protein: "22g", carbs: "78g", fat: "24g" },
    available: true,
  },
  {
    id: "pasta-pesto-gnocchi",
    name: "Basil Pesto Pillow Gnocchi",
    slug: "basil-pesto-pillow-gnocchi",
    category: "pasta",
    description:
      "Hand-rolled potato gnocchi in vibrant Ligurian basil pesto with toasted pine nuts and aged pecorino.",
    longDescription:
      "Feather-light potato gnocchi pan-tossed with crushed Genovese basil, toasted Mediterranean pine nuts, aged pecorino cream, and a bright squeeze of lemon zest.",
    price: 449,
    image: "/images/pasta-pesto.jpg",
    isVeg: true,
    isPopular: true,
    rating: 4.8,
    reviewCount: 164,
    prepTimeMinutes: 12,
    spiceLevel: "mild",
    ingredients: [
      "Hand-Rolled Gnocchi",
      "Genovese Basil Pesto",
      "Toasted Pine Nuts",
      "Aged Pecorino",
      "Lemon Zest",
    ],
    sizes: [
      { id: "classic-bowl", label: "Classic Bowl", priceDelta: 0 },
      { id: "generous-share", label: "Generous Bowl", priceDelta: 130 },
    ],
    addons: [
      { id: "burrata-half", label: "Add Creamy Burrata", price: 99 },
      { id: "sun-dried", label: "Sun-Dried Tomatoes", price: 55 },
    ],
    nutrition: { calories: 670, protein: "19g", carbs: "72g", fat: "32g" },
    available: true,
  },
  {
    id: "pasta-truffle-fettuccine",
    name: "Truffle Mushroom Fettuccine",
    slug: "truffle-mushroom-fettuccine",
    category: "pasta",
    description:
      "Fresh egg ribbon fettuccine coated in wild mushroom cream, thyme butter, and shaved parmesan.",
    longDescription:
      "House-cut golden egg pasta ribbons emulsified with brown butter, sautéed portobello & cremini mushrooms, roasted shallots, and earthy black truffle crema.",
    price: 529,
    image: "/images/pasta-pesto.jpg",
    isVeg: true,
    isBestseller: false,
    isNew: true,
    rating: 4.8,
    reviewCount: 118,
    prepTimeMinutes: 14,
    spiceLevel: "mild",
    ingredients: [
      "Fresh Egg Fettuccine",
      "Portobello & Cremini",
      "Black Truffle Crema",
      "Brown Butter",
      "Parmigiano-Reggiano",
    ],
    sizes: [
      { id: "classic-bowl", label: "Classic Bowl", priceDelta: 0 },
      { id: "generous-share", label: "Generous Bowl", priceDelta: 140 },
    ],
    addons: [
      { id: "herb-chicken", label: "Herb Seared Chicken", price: 120 },
      { id: "extra-parmesan", label: "Extra Shaved Parmesan", price: 55 },
    ],
    nutrition: { calories: 740, protein: "23g", carbs: "76g", fat: "36g" },
    available: true,
  },

  // ================= BURGER =================
  {
    id: "burger-signature-smash",
    name: "Brew & Bite Signature Smash",
    slug: "brew-bite-signature-smash",
    category: "burger",
    description:
      "Double-seared patties, aged sharp cheddar, caramelized onion jam, and smoky house glaze on brioche.",
    longDescription:
      "Two lacy-edged griddle-seared patties layered with melted cheddar, bourbon-caramelized onions, crisp baby arugula, and our burgundy-pepper bistro sauce inside a butter-toasted brioche bun.",
    price: 399,
    image: "/images/hero-burger.jpg",
    isVeg: false,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 342,
    prepTimeMinutes: 12,
    spiceLevel: "mild",
    ingredients: [
      "Double Smashed Patty",
      "Aged Sharp Cheddar",
      "Onion Jam",
      "Milk Brioche Bun",
      "Bistro Sauce",
    ],
    sizes: [
      { id: "single-patty", label: "Classic Single", priceDelta: -60 },
      { id: "double-smash", label: "Signature Double", priceDelta: 0 },
    ],
    addons: [
      { id: "rosemary-fries", label: "Side of Rosemary Fries", price: 99 },
      { id: "fried-egg", label: "Sunny Pasture Egg", price: 50 },
      { id: "crispy-bacon", label: "Smoked Chicken Rashers", price: 75 },
    ],
    nutrition: { calories: 780, protein: "42g", carbs: "48g", fat: "44g" },
    available: true,
  },
  {
    id: "burger-crispy-chicken",
    name: "Buttermilk Crunch Chicken Burger",
    slug: "buttermilk-crunch-chicken-burger",
    category: "burger",
    description:
      "Spiced buttermilk fried chicken breast, dill pickles, tangy cabbage slaw, and honey-mustard aioli.",
    longDescription:
      "Marinated overnight in spiced buttermilk and fried to a shatteringly crisp golden crust. Balanced with crunchy apple-fennel slaw and house dill pickles on toasted brioche.",
    price: 369,
    image: "/images/hero-burger.jpg",
    isVeg: false,
    isPopular: true,
    rating: 4.8,
    reviewCount: 205,
    prepTimeMinutes: 13,
    spiceLevel: "medium",
    ingredients: [
      "Buttermilk Chicken",
      "Crunchy Slaw",
      "Dill Pickles",
      "Honey Mustard Aioli",
      "Toasted Brioche",
    ],
    sizes: [
      { id: "regular-fillet", label: "Classic Burger", priceDelta: 0 },
      { id: "combo-fries", label: "With Truffle Fries", priceDelta: 110 },
    ],
    addons: [
      { id: "melted-cheddar", label: "Melted Cheddar Slice", price: 49 },
      { id: "hot-honey-glaze", label: "Chili Hot Honey", price: 45 },
    ],
    nutrition: { calories: 710, protein: "38g", carbs: "54g", fat: "34g" },
    available: true,
  },
  {
    id: "burger-portobello-brioche",
    name: "Charred Portobello & Halloumi Stack",
    slug: "charred-portobello-halloumi-stack",
    category: "burger",
    description:
      "Balsamic-glazed portobello cap, seared golden halloumi, roasted red pepper relish, and basil mayo.",
    longDescription:
      "A deeply savory vegetarian showstopper combining marinated portobello mushroom, crisp-seared halloumi cheese, baby rocket, and smoky roasted pepper chutney.",
    price: 349,
    image: "/images/hero-burger.jpg",
    isVeg: true,
    isPopular: false,
    isNew: true,
    rating: 4.7,
    reviewCount: 112,
    prepTimeMinutes: 11,
    spiceLevel: "mild",
    ingredients: [
      "Portobello Mushroom",
      "Seared Halloumi",
      "Red Pepper Relish",
      "Basil Aioli",
      "Brioche Bun",
    ],
    sizes: [
      { id: "classic", label: "Classic Stack", priceDelta: 0 },
      { id: "with-fries", label: "With Herb Fries", priceDelta: 110 },
    ],
    addons: [
      { id: "avocado-slices", label: "Sliced Hass Avocado", price: 75 },
      { id: "extra-halloumi", label: "Extra Halloumi Slice", price: 85 },
    ],
    nutrition: { calories: 610, protein: "24g", carbs: "49g", fat: "32g" },
    available: true,
  },

  // ================= DRINKS =================
  {
    id: "drink-iced-caramel-latte",
    name: "Iced Salted Caramel Espresso",
    slug: "iced-salted-caramel-espresso",
    category: "drinks",
    description:
      "Double shot Chikmagalur single-origin espresso layered over cold oat milk and burnt sea-salt caramel.",
    longDescription:
      "Velvety cold milk poured over crystal ice and house-cooked salted caramel, topped with a syrupy double ristretto pulled from our signature medium-roast blend.",
    price: 219,
    image: "/images/drinks-showcase.jpg",
    isVeg: true,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 412,
    prepTimeMinutes: 4,
    ingredients: [
      "Double Espresso",
      "House Salted Caramel",
      "Barista Oat or Whole Milk",
      "Crystal Ice",
    ],
    sizes: [
      { id: "regular-12oz", label: "Regular (350 ml)", priceDelta: 0 },
      { id: "large-16oz", label: "Tall (450 ml)", priceDelta: 50 },
    ],
    addons: [
      { id: "extra-shot", label: "Extra Espresso Shot", price: 50 },
      { id: "oat-milk", label: "Organic Oat Milk", price: 40 },
      { id: "vanilla-foam", label: "Vanilla Cold Foam", price: 45 },
    ],
    nutrition: { calories: 190, protein: "5g", carbs: "26g", fat: "7g" },
    available: true,
  },
  {
    id: "drink-ceremonial-matcha",
    name: "Iced Ceremonial Matcha Oat Latte",
    slug: "iced-ceremonial-matcha-oat-latte",
    category: "drinks",
    description:
      "First-harvest Uji matcha hand-whisked to order over creamy oat milk with Madagascar vanilla.",
    longDescription:
      "Stone-ground shade-grown Japanese matcha whisked by hand with bamboo chasen and gently poured over chilled oat milk sweetened with raw agave.",
    price: 249,
    image: "/images/drinks-matcha.jpg",
    isVeg: true,
    isPopular: true,
    rating: 4.8,
    reviewCount: 229,
    prepTimeMinutes: 4,
    ingredients: [
      "Uji Ceremonial Matcha",
      "Organic Oat Milk",
      "Madagascar Vanilla",
      "Light Agave",
    ],
    sizes: [
      { id: "iced-12oz", label: "Iced (350 ml)", priceDelta: 0 },
      { id: "hot-10oz", label: "Warm Ceramic Cup", priceDelta: 0 },
      { id: "large-16oz", label: "Large Iced (450 ml)", priceDelta: 50 },
    ],
    addons: [
      { id: "strawberry-puree", label: "Fresh Strawberry Puree", price: 45 },
      { id: "espresso-dirty", label: "Make it Dirty (+1 Shot)", price: 55 },
    ],
    nutrition: { calories: 160, protein: "4g", carbs: "21g", fat: "6g" },
    available: true,
  },
  {
    id: "drink-hibiscus-spritz",
    name: "Strawberry Hibiscus Sparkling Spritz",
    slug: "strawberry-hibiscus-sparkling-spritz",
    category: "drinks",
    description:
      "Cold-steeped hibiscus tea, crushed summer strawberries, fresh rosemary, and crisp sparkling botanical soda.",
    longDescription:
      "Bright, zero-proof refresher brewed with tart crimson hibiscus petals, muddled strawberries, a twist of blood orange, and sparkling mineral water.",
    price: 209,
    image: "/images/drinks-showcase.jpg",
    isVeg: true,
    isNew: true,
    rating: 4.8,
    reviewCount: 141,
    prepTimeMinutes: 3,
    ingredients: [
      "Crimson Hibiscus Tea",
      "Crushed Strawberries",
      "Fresh Rosemary",
      "Sparkling Mineral Water",
    ],
    sizes: [
      { id: "glass-14oz", label: "Single Glass", priceDelta: 0 },
      { id: "carafe-32oz", label: "Table Carafe (Serves 3)", priceDelta: 260 },
    ],
    addons: [
      { id: "extra-berries", label: "Extra Muddled Berries", price: 40 },
    ],
    nutrition: { calories: 95, protein: "0g", carbs: "23g", fat: "0g" },
    available: true,
  },

  // ================= DESSERTS =================
  {
    id: "dessert-classic-tiramisu",
    name: "Espresso Mascarpone Tiramisu",
    slug: "espresso-mascarpone-tiramisu",
    category: "desserts",
    description:
      "Savoiardi biscuits soaked in fresh house espresso, layered with whipped mascarpone and Dutch cocoa.",
    longDescription:
      "Prepared daily in small trays using espresso pulled from our house blend, velvety mascarpone cream, free-range zabaglione, and bittersweet dark cocoa dusting.",
    price: 319,
    image: "/images/hero-dessert.jpg",
    isVeg: true,
    isPopular: true,
    isBestseller: true,
    rating: 4.9,
    reviewCount: 389,
    prepTimeMinutes: 5,
    ingredients: [
      "Whipped Mascarpone",
      "House Espresso",
      "Savoiardi Ladyfingers",
      "Dutch Dark Cocoa",
    ],
    sizes: [
      { id: "single-slice", label: "Individual Portion", priceDelta: 0 },
      { id: "share-duo", label: "Sharing Tray for Two", priceDelta: 240 },
    ],
    addons: [
      { id: "espresso-pour", label: "Warm Espresso Pour-Over", price: 60 },
      { id: "pistachio-crumb", label: "Roasted Pistachio Crumble", price: 55 },
    ],
    nutrition: { calories: 420, protein: "8g", carbs: "38g", fat: "26g" },
    available: true,
  },
  {
    id: "dessert-basque-cheesecake",
    name: "Burnt Basque Berry Cheesecake",
    slug: "burnt-basque-berry-cheesecake",
    category: "desserts",
    description:
      "Caramelized crust with a molten cream-cheese center, warm blackberry compote, and fresh orchard figs.",
    longDescription:
      "Baked hot for a deeply toasted, bittersweet top and a custard-soft center. Served at room temperature with macerated berries and ripe figs.",
    price: 349,
    image: "/images/dessert-cheesecake.jpg",
    isVeg: true,
    isPopular: true,
    rating: 4.9,
    reviewCount: 215,
    prepTimeMinutes: 5,
    ingredients: [
      "Whipped Cream Cheese",
      "Madagascar Vanilla Bean",
      "Blackberry Compote",
      "Fresh Figs",
    ],
    sizes: [{ id: "single-slice", label: "Classic Slice", priceDelta: 0 }],
    addons: [
      { id: "extra-compote", label: "Extra Warm Berry Compote", price: 50 },
      { id: "vanilla-gelato", label: "Scoop of Vanilla Gelato", price: 85 },
    ],
    nutrition: { calories: 460, protein: "9g", carbs: "34g", fat: "32g" },
    available: true,
  },
  {
    id: "dessert-butter-croissant",
    name: "Cultured Butter Croissant & Jam",
    slug: "cultured-butter-croissant",
    category: "desserts",
    description:
      "27-layer laminated French-butter pastry baked golden each morning, served with house berry preserve.",
    longDescription:
      "Crisp honeycomb shatter outside, cloud-soft cultured butter crumb inside. Served warm with whipped mascarpone butter and seasonal house jam.",
    price: 189,
    image: "/images/dessert-cheesecake.jpg",
    isVeg: true,
    rating: 4.7,
    reviewCount: 162,
    prepTimeMinutes: 4,
    ingredients: [
      "French Cultured Butter",
      "Organic Pastry Flour",
      "House Berry Preserve",
    ],
    sizes: [
      { id: "single", label: "Single Pastry", priceDelta: 0 },
      { id: "pair", label: "Box of Two", priceDelta: 150 },
    ],
    addons: [
      { id: "dark-chocolate-dip", label: "Warm Dark Chocolate Dip", price: 65 },
    ],
    nutrition: { calories: 340, protein: "6g", carbs: "36g", fat: "19g" },
    available: true,
  },

  // ================= SNACKS =================
  {
    id: "snack-truffle-parmesan-fries",
    name: "Truffle Parmesan Rosemary Fries",
    slug: "truffle-parmesan-rosemary-fries",
    category: "snacks",
    description:
      "Double-cooked hand-cut fries tossed in crispy rosemary, truffle salt, aged parmesan, and roasted garlic aioli.",
    longDescription:
      "Crisp outside and fluffy inside, tossed straight from the fryer with aromatic rosemary needles, grated Parmigiano-Reggiano, and served with whipped lemon-garlic aioli.",
    price: 249,
    image: "/images/snacks-platter.jpg",
    isVeg: true,
    isPopular: true,
    isBestseller: true,
    rating: 4.8,
    reviewCount: 298,
    prepTimeMinutes: 9,
    ingredients: [
      "Kennebec Potatoes",
      "White Truffle Salt",
      "Parmigiano-Reggiano",
      "Fresh Rosemary",
      "Garlic Herb Aioli",
    ],
    sizes: [
      { id: "regular", label: "Table Bowl", priceDelta: 0 },
      { id: "share", label: "Large Share Platter", priceDelta: 110 },
    ],
    addons: [
      { id: "extra-aioli", label: "Extra Herb Aioli Dip", price: 40 },
      { id: "chili-cheese", label: "Warm Aged Cheddar Sauce", price: 70 },
    ],
    nutrition: { calories: 480, protein: "9g", carbs: "56g", fat: "24g" },
    available: true,
  },
  {
    id: "snack-sourdough-garlic-bread",
    name: "Charred Sourdough Garlic Loaf",
    slug: "charred-sourdough-garlic-loaf",
    category: "snacks",
    description:
      "Thick-sliced house sourdough brushed with roasted garlic-parsley butter and blistered mozzarella.",
    longDescription:
      "Golden, chewy wood-fired sourdough slices drenched in confit garlic compound butter, parsley, flaky sea salt, and bubbling mozzarella.",
    price: 229,
    image: "/images/snacks-platter.jpg",
    isVeg: true,
    isPopular: true,
    rating: 4.8,
    reviewCount: 184,
    prepTimeMinutes: 8,
    ingredients: [
      "House Sourdough",
      "Confit Garlic Butter",
      "Fresh Parsley",
      "Fior di Latte Mozzarella",
    ],
    sizes: [
      { id: "4-pieces", label: "4 Thick Slices", priceDelta: 0 },
      { id: "8-pieces", label: "8 Slices (Share)", priceDelta: 140 },
    ],
    addons: [
      { id: "marinara-dip", label: "Warm San Marzano Dip", price: 55 },
    ],
    nutrition: { calories: 410, protein: "12g", carbs: "48g", fat: "19g" },
    available: true,
  },
  {
    id: "snack-mozzarella-arancini",
    name: "Crispy Saffron Mozzarella Arancini",
    slug: "crispy-saffron-mozzarella-arancini",
    category: "snacks",
    description:
      "Golden risotto croquettes stuffed with molten mozzarella over spicy San Marzano dipping sauce.",
    longDescription:
      "Creamy saffron Arborio risotto shaped around fresh mozzarella cubes, rolled in crisp panko, fried golden, and plated over warm basil marinara.",
    price: 299,
    image: "/images/snacks-platter.jpg",
    isVeg: true,
    isNew: true,
    rating: 4.9,
    reviewCount: 132,
    prepTimeMinutes: 10,
    ingredients: [
      "Saffron Risotto",
      "Fresh Mozzarella",
      "San Marzano Marinara",
      "Aged Parmesan",
    ],
    sizes: [
      { id: "4-bites", label: "4 Pieces", priceDelta: 0 },
      { id: "6-bites", label: "6 Pieces", priceDelta: 120 },
    ],
    addons: [
      { id: "truffle-aioli", label: "Black Truffle Aioli", price: 55 },
    ],
    nutrition: { calories: 520, protein: "16g", carbs: "54g", fat: "26g" },
    available: true,
  },
];

export const MENU_ITEMS: MenuItem[] = RAW_MENU_ITEMS.map((item, idx) => {
  const baseDate = new Date(Date.UTC(2026, 10, 1 + idx, 9, 0, 0)).toISOString();
  return {
    ...item,
    sku: item.sku ?? `BB-${item.category.slice(0, 3).toUpperCase()}-${String(idx + 101)}`,
    foodType: item.foodType ?? (item.isVeg ? "veg" : "non_veg"),
    availabilityStatus: item.availabilityStatus ?? (item.available ? "available" : "out_of_stock"),
    publishStatus: item.publishStatus ?? "published",
    galleryImages: item.galleryImages ?? [item.image],
    taxRate: item.taxRate ?? 5,
    allergens: item.allergens ?? (item.category === "drinks" ? ["Dairy / Oat Option"] : ["Gluten", "Dairy"]),
    dietaryInfo: item.dietaryInfo ?? (item.isVeg ? ["Vegetarian Friendly"] : ["High Protein"]),
    customizationGroups:
      item.customizationGroups ??
      (item.addons?.length
        ? [
            {
              id: `grp-${item.id}-addons`,
              name: "Signature Add-Ons",
              required: false,
              minSelection: 0,
              maxSelection: item.addons.length,
              options: item.addons.map((a) => ({
                id: a.id,
                label: a.label,
                additionalPrice: a.price,
              })),
            },
          ]
        : []),
    createdAt: item.createdAt ?? baseDate,
    updatedAt: item.updatedAt ?? baseDate,
  };
});
