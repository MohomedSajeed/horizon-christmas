// Horizon Campus — Interactive 3D Christmas Tree Configuration (Refined Editorial Palette)

export const MAX_ORNAMENTS_PER_STUDENT = 3;
export const ADMIN_PIN = 'horizon2026';

export const FACULTIES = [
  'Faculty of IT',
  'Faculty of Engineering',
  'Faculty of Management',
  'Faculty of Science',
  'Faculty of Education',
  'Faculty of Law',
  'International Relations',
  'Kandy Campus',
  'Malabe Campus',
  'Alumni & Staff',
];

// Primary Sculpted Base Shapes
export const ORNAMENT_SHAPES = [
  { id: 'bauble',    label: 'Bauble' },
  { id: 'drop',      label: 'Finial Drop' },
  { id: 'star',      label: 'Star' },
  { id: 'bell',      label: 'Bell' },
  { id: 'wreath',    label: 'Wreath' },
  { id: 'candycane', label: 'Candy Cane' },
];

// Combinable 3D Add-On Items (Students can layer multiple items onto ONE ornament!)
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

// Genuine, Warm, Editorial Christmas Wishes from Horizon Campus (No cheesy AI clichés)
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
  "Warm holiday wishes from Horizon Campus, {name}. Here is to good health, bright ideas, and great memories in the year ahead.",
  "Dear {name}, may this Christmas fill your days with gratitude, laughter, and the quiet comfort of home.",
  "Wishing you a wonderful holiday season, {name}. We look forward to welcoming you back to campus for another remarkable year.",
  "Merry Christmas, {name}. May the light of the season stay with you through every lecture, project, and new horizon ahead.",
];

export const DEFAULT_ORNAMENT_CONFIG = {
  shape: 'bauble',
  material: 'glass',
  primaryColor: '#A61C2B',
  accentColor: '#C9973E',
  pattern: 'swirls',
  charms: ['gingerbread', 'velvet_bow'], // Multi-item default showcase!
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
  { name: 'Pasindu Wickramasinghe', faculty: 'Faculty of IT', note: 'Cheers to 2027.' },
  { name: 'Chathuri Alwis', faculty: 'Kandy Campus', note: 'Love decorating our tree together.' },
  { name: 'Malith Rodrigo', faculty: 'Faculty of Science', note: 'Stay curious and enjoy the break.' },
  { name: 'Tashini De Mel', faculty: 'Faculty of Management', note: 'Warmest wishes to everyone.' },
  { name: 'Nipun Samarasinghe', faculty: 'Faculty of Engineering', note: 'Proud to be part of Horizon Campus.' },
  { name: 'Oshadi Rathnayake', faculty: 'Faculty of Law', note: 'Wishing peace and happiness this Christmas.' },
];
