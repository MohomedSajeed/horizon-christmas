// Horizon Campus Kandy — Interactive 3D Christmas Tree Configuration

export const MAX_ORNAMENTS_PER_STUDENT = 3;
export const ADMIN_PIN = 'horizon2026';

export const FACULTIES = [
  'Faculty of Education',
  'Faculty of IT',
  'Faculty of Management',
  'Faculty of Science',
  'Faculty of Technology',
  'Faculty of Law',
  'International Programs',
  'La Trobe University',
  'Horizon Kandy',
  'Marketing Department',
  'HR Department',
  'IT Department',
  'Procurement',
  'Finance Department',
  'Academic Staff',
];

// 16 Handcrafted Standalone 3D Christmas Ornaments (Clean, Simple, Zero Overwhelm!)
export const ORNAMENT_SHAPES = [
  { id: 'bauble',      label: 'Classic Bauble' },
  { id: 'gingerbread', label: 'Gingerbread Man' },
  { id: 'snowman',     label: 'Snowman' },
  { id: 'reindeer',    label: 'Reindeer' },
  { id: 'santa_claus', label: 'Mini Santa' },
  { id: 'star',        label: 'Christmas Star' },
  { id: 'bell',        label: 'Jingle Bell' },
  { id: 'wreath',      label: 'Pine Wreath' },
  { id: 'candycane',   label: 'Candy Cane' },
  { id: 'giftbox',     label: 'Gift Box' },
  { id: 'snowflake',   label: 'Snowflake' },
  { id: 'stocking',    label: 'Stocking' },
  { id: 'angel',       label: 'Holiday Angel' },
  { id: 'tree_mini',   label: 'Mini Tree' },
  { id: 'mitten',      label: 'Cozy Mitten' },
  { id: 'drop',        label: 'Crystal Finial' },
];

// Kept for backward compatibility when displaying metadata of any previously submitted student ornaments
export const ORNAMENT_CHARMS = [
  { id: 'gingerbread', label: 'Gingerbread Man' },
  { id: 'snowman',     label: 'Mini Snowman' },
  { id: 'velvet_bow',  label: 'Silk Bow' },
  { id: 'holly',       label: 'Holly & Berries' },
  { id: 'mini_gift',   label: 'Mini Gift' },
  { id: 'santa_hat',   label: 'Santa Hat' },
  { id: 'gold_star',   label: 'Hanging Star' },
  { id: 'antlers',     label: 'Reindeer Antlers' },
  { id: 'pinecone',    label: 'Frosted Cone' },
];

export const ORNAMENT_MATERIALS = [
  { id: 'glass',   label: 'Blown Glass' },
  { id: 'gold',    label: 'Brushed Metal' },
  { id: 'velvet',  label: 'Matte Velvet' },
  { id: 'frosted', label: 'Frosted Frost' },
];

export const ORNAMENT_PATTERNS = [
  { id: 'solid',   label: 'Pure' },
  { id: 'stripes', label: 'Striped' },
  { id: 'dots',    label: 'Snowfall' },
  { id: 'swirls',  label: 'Filigree' },
  { id: 'plaid',   label: 'Tartan' },
  { id: 'ombre',   label: 'Gradient' },
];

// Curated Luxury Festive Palette
export const COLOR_PALETTE = [
  '#A61C2B', // Deep Crimson
  '#C9973E', // Champagne Gold
  '#1B5E43', // Pine Emerald
  '#1E3A5F', // Midnight Navy
  '#F5F1E8', // Warm Ivory
  '#7C2D4A', // Mulled Berry
  '#B85D3B', // Spiced Copper
  '#3B6E8C', // Winter Slate Blue
  '#262A34', // Obsidian Matte
  '#D97762', // Rose Terracotta
  '#5C467A', // Plum Velvet
  '#8FA89B', // Frosted Sage
];

export const HORIZON_WISHES = [
  "Wishing you a peaceful Christmas and a rewarding year ahead, {name}. Thank you for being part of the Horizon Campus community.",
  "Warmest season’s greetings, {name}. May the holidays bring quiet rest, time with the people you love, and fresh energy for 2027.",
  "Dear {name}, thank you for helping decorate our campus tree. May your coming year be filled with curiosity, growth, and proud milestones.",
  "Merry Christmas, {name}. From everyone at Horizon Campus, we wish you joy this season and every success in the chapters ahead.",
  "May this festive season bring warmth to your home and clarity to your goals, {name}. Happy holidays from Horizon Campus.",
  "Dear {name}, may the year ahead reward your hard work with new opportunities, lasting friendships, and meaningful achievements.",
  "Season’s greetings, {name}. Take a moment to celebrate everything you accomplished this year — the Horizon Campus family is proud of you.",
  "Wishing you and your family a bright, joyful Christmas and a healthy, inspiring New Year, {name}.",
  "Dear {name}, thank you for adding your personal touch to the Horizon Campus tree. May your holidays be restful and memorable.",
  "Merry Christmas and Happy New Year, {name}. May every step you take at Horizon Campus lead you closer to your ambitions.",
];

export const DEFAULT_ORNAMENT_CONFIG = {
  shape: 'bauble',
  material: 'glass',
  primaryColor: '#A61C2B',
  accentColor: '#C9973E',
  pattern: 'swirls',
  charms: [],
  initials: '',
};

export const DEMO_STUDENTS = [
  { name: 'Aisha Perera', faculty: 'Faculty of IT', note: 'Wishing everyone a restful holiday season.' },
  { name: 'Kavindu Silva', faculty: 'Faculty of Engineering', note: 'Merry Christmas to all at Horizon.' },
  { name: 'Nethmi Fernando', faculty: 'Faculty of Management', note: 'Grateful for an unforgettable year on campus.' },
  { name: 'Tharindu Jayawardena', faculty: 'Kandy Campus', note: 'Warm greetings from Kandy Campus.' },
  { name: 'Dinithi Rajapaksa', faculty: 'Faculty of Science', note: 'Here is to a bright 2027 ahead.' },
  { name: 'Shehan Bandara', faculty: 'Faculty of Law', note: 'Peace and joy to every student and lecturer.' },
  { name: 'Amaya Wijesinghe', faculty: 'Faculty of IT', note: 'Happy holidays, friends.' },
  { name: 'Rashmika Dias', faculty: 'Faculty of Education', note: 'Wishing warmth and kindness to all.' },
  { name: 'Dilshan Mendis', faculty: 'Malabe Campus', note: 'Merry Christmas Horizon Campus.' },
  { name: 'Sanduni Kumari', faculty: 'Faculty of Management', note: 'May the new year bring great milestones.' },
  { name: 'Isuru Senanayake', faculty: 'Faculty of Engineering', note: 'See you all in the new semester.' },
  { name: 'Hasini Gunasekara', faculty: 'International Relations', note: 'Season’s greetings from our batch.' },
];
