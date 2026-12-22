export interface EnhancedReview {
  id: string;
  productId: string;
  productName?: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  verified?: boolean;
  helpfulCount?: number;
  dateLabel: string;
  createdAt?: unknown;
}

const LOCAL_REVIEWS_KEY = 'nexora_tech_reviews_v1';
const LOCAL_HELPFUL_KEY = 'nexora_tech_review_helpful_v1';

export const SEEDED_REVIEWS: EnhancedReview[] = [
  {
    id: 'seed-rev-1',
    productId: 'nx-esp32-devkit-v1',
    productName: 'ESP32 DevKit V1 (30-Pin WROOM-32)',
    userId: 'student-1',
    userName: 'Aarav Kulkarni',
    rating: 5,
    title: 'Flashed cleanly on first try',
    comment: 'Used this board for our obstacle-avoiding RC rover capstone. Wi-Fi reconnects reliably, CP2102 USB driver detected instantly on Windows 11, and pin labels are crisp and readable.',
    verified: true,
    helpfulCount: 18,
    dateLabel: '2 days ago',
  },
  {
    id: 'seed-rev-2',
    productId: 'nx-esp32-devkit-v1',
    productName: 'ESP32 DevKit V1 (30-Pin WROOM-32)',
    userId: 'student-2',
    userName: 'Sneha Nair',
    rating: 5,
    title: 'Rock-solid MQTT & sensor hub',
    comment: 'Running DHT11, SSD1306 OLED, and a 4-channel relay simultaneously with zero brownouts. Anti-static packaging arrived safely in 2 days.',
    verified: true,
    helpfulCount: 11,
    dateLabel: '1 week ago',
  },
  {
    id: 'seed-rev-3',
    productId: 'nx-drone-kit-f450',
    productName: 'Quadcopter Drone Kit (F450 Frame, BLDC, ESC, FC, LiPo, TX/RX)',
    userId: 'student-3',
    userName: 'Rohan Deshmukh',
    rating: 5,
    title: 'Complete kit for our college aero club',
    comment: 'Everything matched well—balanced propellers, sturdy F450 arms, and solid ESC solder pads. Followed the wiring notes and lifted off smoothly on our first field test.',
    verified: true,
    helpfulCount: 24,
    dateLabel: '4 days ago',
  },
  {
    id: 'seed-rev-4',
    productId: 'nx-rc-car-kit-4wd',
    productName: 'Remote Control (RC) Car Kit (4WD Chassis, BO Motors, Driver, RF)',
    userId: 'student-4',
    userName: 'Priya Menon',
    rating: 4,
    title: 'Great chassis, fast assembly',
    comment: 'Pre-cut acrylic decks line up cleanly with the brass standoffs. Motors have good torque for indoor floors. Add an extra 9V/7.4V pack if you plan to run heavy ultrasonic + servo sweeps.',
    verified: true,
    helpfulCount: 9,
    dateLabel: '5 days ago',
  },
  {
    id: 'seed-rev-5',
    productId: 'nx-arduino-uno-r3',
    productName: 'Arduino Uno Rev3 (ATmega328P DIP)',
    userId: 'student-5',
    userName: 'Karthik Reddy',
    rating: 5,
    title: 'Essential lab board with DIP chip',
    comment: 'Socketed ATmega328P is super helpful when you accidentally short a pin during semester lab exams. Shipped with a solid USB cable and GST bill.',
    verified: true,
    helpfulCount: 15,
    dateLabel: '1 week ago',
  },
  {
    id: 'seed-rev-6',
    productId: 'nx-hcsr04-sensor',
    productName: 'HC-SR04 Ultrasonic Distance Sensor',
    userId: 'student-6',
    userName: 'Ananya Verma',
    rating: 5,
    title: 'Accurate readings down to 2 cm',
    comment: 'Consistent measurements on our tank-level indicator project. Remember to use a voltage divider on ECHO when pairing with an ESP32!',
    verified: true,
    helpfulCount: 14,
    dateLabel: '9 days ago',
  },
  {
    id: 'seed-rev-7',
    productId: 'nx-lcd-16x2-i2c',
    productName: '16×2 Alphanumeric LCD Display with I2C Interface',
    userId: 'student-7',
    userName: 'Vikram Joshi',
    rating: 4,
    title: 'Only two data wires needed',
    comment: 'Blue backlight looks sharp and address 0x27 worked out of the box with LiquidCrystal_I2C. Just tweak the tiny contrast pot on the back if characters look faint.',
    verified: true,
    helpfulCount: 7,
    dateLabel: '2 weeks ago',
  },
  {
    id: 'seed-rev-8',
    productId: 'nx-l298n-driver',
    productName: 'L298N Dual H-Bridge Motor Driver',
    userId: 'student-8',
    userName: 'Meera Iyer',
    rating: 4,
    title: 'Handles 4 BO motors easily',
    comment: 'Large heatsink keeps temperatures comfortable even under sustained rover driving. Clear screw terminals save lots of wiring time.',
    verified: true,
    helpfulCount: 6,
    dateLabel: '2 weeks ago',
  },
];

export function loadLocalReviews(): EnhancedReview[] {
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalReview(review: EnhancedReview): EnhancedReview[] {
  const existing = loadLocalReviews();
  const next = [review, ...existing.filter((r) => r.id !== review.id)];
  try {
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadHelpfulIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_HELPFUL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleHelpfulId(reviewId: string): string[] {
  const current = loadHelpfulIds();
  const next = current.includes(reviewId)
    ? current.filter((id) => id !== reviewId)
    : [...current, reviewId];
  try {
    localStorage.setItem(LOCAL_HELPFUL_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function mergeReviews(
  productId: string | null,
  cloudReviews: EnhancedReview[] = [],
  localReviews: EnhancedReview[] = loadLocalReviews()
): EnhancedReview[] {
  const map = new Map<string, EnhancedReview>();
  for (const r of [...localReviews, ...cloudReviews, ...SEEDED_REVIEWS]) {
    if (productId && r.productId !== productId) continue;
    if (!map.has(r.id)) {
      map.set(r.id, r);
    }
  }
  return Array.from(map.values());
}
