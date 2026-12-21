export type TargetingCategoryId =
  | 'jobs'
  | 'ecommerce'
  | 'fashion'
  | 'beauty'
  | 'tech'
  | 'business'
  | 'education'
  | 'food'
  | 'health'
  | 'realestate'
  | 'events';

export interface TargetingCategoryMeta {
  id: TargetingCategoryId;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export interface MetaTargetingKeyword {
  keyword: string;
  categoryId: TargetingCategoryId;
  categoryLabel: string;
  tags?: string;
}

export const META_TARGETING_CATEGORIES: TargetingCategoryMeta[] = [
  {
    id: 'jobs',
    label: 'Jobs & Career',
    shortLabel: 'Jobs',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  {
    id: 'ecommerce',
    label: 'E-commerce & Online Shopping',
    shortLabel: 'Shopping',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  {
    id: 'fashion',
    label: 'Fashion, Clothing & Lifestyle',
    shortLabel: 'Fashion',
    badgeClass: 'border-pink-500/40 bg-pink-500/15 text-pink-300',
  },
  {
    id: 'beauty',
    label: 'Beauty & Personal Care',
    shortLabel: 'Beauty',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
  {
    id: 'tech',
    label: 'Gadgets, Tech & Electronics',
    shortLabel: 'Tech',
    badgeClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  },
  {
    id: 'business',
    label: 'Business & Entrepreneurship',
    shortLabel: 'Business',
    badgeClass: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  },
  {
    id: 'education',
    label: 'Education & Admission',
    shortLabel: 'Education',
    badgeClass: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  },
  {
    id: 'food',
    label: 'Food & Restaurants',
    shortLabel: 'Food',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  {
    id: 'health',
    label: 'Health, Fitness & Medical',
    shortLabel: 'Health',
    badgeClass: 'border-lime-500/40 bg-lime-500/15 text-lime-300',
  },
  {
    id: 'realestate',
    label: 'Real Estate, Auto & Travel',
    shortLabel: 'Real Estate',
    badgeClass: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  },
  {
    id: 'events',
    label: 'Events, Decor & Others',
    shortLabel: 'Events & Decor',
    badgeClass: 'border-teal-500/40 bg-teal-500/15 text-teal-300',
  },
];

const RAW_KEYWORDS: Record<TargetingCategoryId, string[]> = {
  jobs: [
    'Job seekers',
    'Job hunting',
    'Employment',
    'Government jobs',
    'BCS & Govt Job Preparation',
    'Banking jobs',
    'Private bank careers',
    'Remote work',
    'Work from home',
    'Freelancers',
    'Upwork & Fiverr freelancers',
    'Fresh graduates',
    'HR & Recruitment',
    'Part-time jobs',
    'Garments & Textile jobs',
    'Corporate job circulars',
    'Overseas jobs & Manpower',
    'IT & Software engineers',
    'Sales & Marketing executives',
    'Delivery rider & Logistics jobs',
  ],
  ecommerce: [
    'Online shopping',
    'Engaged Shoppers',
    'Cash on Delivery buyers',
    'Daraz / Marketplace shoppers',
    'Facebook Live shopping buyers',
    'Bulk buyers',
    'Wholesale trade',
    'Resellers & Dropshippers',
    'Discount & Coupon hunters',
    'Home delivery convenience',
    'Flash sale shoppers',
    'F-commerce shoppers',
    'Import & China sourcing buyers',
    'Baby product online shoppers',
    'Festival & Eid shopping',
    'Mobile banking (bKash/Nagad) users',
  ],
  fashion: [
    "Men's fashion",
    "Women's fashion",
    'Saree & Kurti',
    'Three-piece & Salwar Kameez',
    'Hijab / Modest wear / Borka',
    'Panjabi & Eid collection',
    'T-shirts & Casual wear',
    'Denim & Jeans',
    'Kids clothing & Apparel',
    'Footwear & Sneakers',
    'Leather shoes & Loafers',
    'Watches & Horology',
    'Jewelry & Gold-plated ornaments',
    'Handbags & Backpacks',
    'Sunglasses & Eyewear',
    'Luxury goods & Premium brands',
    'Boutique & Designer wear',
  ],
  beauty: [
    'Skincare',
    'Korean skincare (K-Beauty)',
    'Makeup & Cosmetics',
    'Hair care & Anti-hairfall',
    'Salon & Spa services',
    'Bridal makeover & Mehndi',
    'Perfume & Fragrances (Attar/EDT)',
    "Men's grooming & Beard care",
    'Anti-aging & Serum care',
    'Sunscreen & Daily moisturizer',
    'Organic & Herbal beauty',
    'Personal care & Hygiene',
    'Nail art & Beauty parlor',
    'Lipstick & Eye makeup',
    'Whitening & Brightening cream buyers',
  ],
  tech: [
    'Smartphones',
    'iPhone & Apple enthusiasts',
    'Android phone buyers',
    'Laptops & Notebooks',
    'Desktop PC & Custom builds',
    'Mobile accessories & Chargers',
    'Smartwatches & Fitness bands',
    'Bluetooth earbuds & TWS',
    'DSLR Cameras & Photography gear',
    'Gaming gear & Consoles',
    'Home appliances & Kitchen electronics',
    'Smart TV & Streaming devices',
    'Wi-Fi routers & Networking',
    'CCTV & Smart home security',
    'Power banks & Gadgets',
    'Tech early adopters',
  ],
  business: [
    'Small business owners',
    'Facebook Page admins',
    'E-commerce sellers',
    'Retailers & Shop owners',
    'Investors & Angel investors',
    'Startups & Founders',
    'Digital marketing',
    'Social media marketing',
    'Meta Business Suite users',
    'Garment factory owners',
    'Real estate developers',
    'Import & Export business',
    'B2B decision makers',
    'Agro & Dairy farm entrepreneurs',
    'Restaurant & Cafe owners',
    'Self-employed professionals',
  ],
  education: [
    'University students',
    'HSC / SSC candidates',
    'IELTS / Spoken English',
    'Study abroad (UK/USA/Canada/Australia)',
    'University admission test candidates',
    'Medical & Engineering admission',
    'BCS & Bank Job Coaching',
    'Coaching centers',
    'Online courses & Skill development',
    'Graphic design & Video editing learners',
    'Web development & Coding',
    'Parents of school children',
    'Scholarship seekers',
    'Madrasa & Islamic education',
    'M.B.A & Postgraduate aspirants',
  ],
  food: [
    'Fast food lovers',
    'Burger, Pizza & Fried chicken',
    'Coffee & Cafe culture',
    'Biryani & Traditional Bangladeshi food',
    'Street food',
    'Home-made food & Tiffin',
    'Grocery delivery',
    'Bakery, Cakes & Pastry',
    'Buffet & Fine dining',
    'Food delivery app users (Foodpanda/Pathao)',
    'Catering & Event food',
    'Sweets & Desserts',
    'Dry food, Pickles & Honey',
    'Tea lovers',
    'Healthy meal prep',
  ],
  health: [
    'Gym & Fitness',
    'Weight loss & Slimming',
    'Organic & Chemical-free food',
    'Dental care & Orthodontics',
    'Pharmacy & Medicine',
    'Mother & Baby care',
    'New parents (0-3 years baby)',
    'Diabetes & Blood pressure care',
    'Diagnostics & Hospital checkup',
    'Skin clinic & Dermatology',
    'Yoga & Meditation',
    'Protein supplements & Nutrition',
    'Physiotherapy & Pain relief',
    'Eye care & Optical clinic',
    'Homeopathy & Unani medicine',
  ],
  realestate: [
    'Property buyers',
    'Flat / Apartment seekers',
    'Land & Plot investors',
    'Commercial office space',
    'Car & Automobile buyers',
    'Motorcycle & Bike lovers',
    'Used car & Reconditioned car buyers',
    'Car accessories & Modification',
    'Travel & Tourism',
    'Visa & Work permit consultancy',
    'Umrah & Hajj packages',
    'Hotels & Resorts (Cox’s Bazar/Sylhet/Sajek)',
    'Air tickets & Holiday packages',
    'Interior architecture & Construction',
  ],
  events: [
    'Wedding planning & Bridal events',
    'Wedding photography & Cinematography',
    'Event management & Stage decor',
    'Interior design & Home furniture',
    'Home decor & Lighting',
    'Islamic lifestyle & Books',
    'Sports, Cricket & Football fans',
    'Gaming & Esports (PUBG/Free Fire/Valorant)',
    'Pet care (Cats & Dogs)',
    'Gardening & Indoor plants',
    'Books & Literature',
    'Gifts, Flowers & Personalized items',
    'Charity & Social welfare',
    'Local music & Short drama audiences',
  ],
};

const CATEGORY_MAP = Object.fromEntries(
  META_TARGETING_CATEGORIES.map((c) => [c.id, c])
) as Record<TargetingCategoryId, TargetingCategoryMeta>;

export const META_TARGETING_KEYWORDS: MetaTargetingKeyword[] = (
  Object.entries(RAW_KEYWORDS) as [TargetingCategoryId, string[]][]
).flatMap(([categoryId, list]) => {
  const cat = CATEGORY_MAP[categoryId];
  return list.map((keyword) => ({
    keyword,
    categoryId,
    categoryLabel: cat.label,
    tags: `${keyword} ${cat.label} ${cat.shortLabel}`.toLowerCase(),
  }));
});
