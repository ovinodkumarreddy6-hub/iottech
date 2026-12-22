export type AppRoute =
  | 'home'
  | 'ai-generator'
  | 'circuit-designer'
  | 'code-generator'
  | 'products'
  | 'product-detail'
  | 'cart'
  | 'delivery'
  | 'offers'
  | 'learn'
  | 'compare'
  | 'orders'
  | 'track'
  | 'iot'
  | 'about'
  | 'docs'
  | 'contact'
  | 'profile'
  | 'admin';

export interface SavedProject {
  id: string;
  title: string;
  kind: 'blueprint' | 'circuit' | 'code';
  board: string;
  summary: string;
  code?: string;
  codeFilename?: string;
  createdAt: string;
}

export type OrderStatus =
  | 'order_placed'
  | 'payment_confirmed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'upi' | 'razorpay' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type DeliverySpeed = 'standard' | 'express' | 'pickup';

export interface LiveCoordinates {
  lat: number;
  lng: number;
}

export interface LocalOrderSnapshot {
  orderId: string;
  customerName: string;
  phone: string;
  email: string;
  addressText: string;
  coordinates?: LiveCoordinates;
  deliverySpeed: DeliverySpeed;
  paymentMethod: PaymentMethod;
  deliveryNote?: string;
  items: CartItem[];
  subtotal: number;
  couponCode?: string;
  couponDiscount: number;
  gstAmount: number;
  deliveryCharge: number;
  total: number;
  estimatedDelivery: string;
  currentStepIndex: number; // 0..3: Order Confirmed -> Packed -> Out for Delivery -> Delivered
  createdAt: string;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  phone?: string;
  email?: string;
  authMethod: 'phone' | 'google';
  addresses: Address[];
  interests: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  modelNumber?: string;
  description: string;
  price: number;
  discountPrice?: number;
  rating?: number;
  reviewCount?: number;
  stock: number;
  imageUrl: string;
  gallery?: string[];
  operatingVoltage?: string;
  currentConsumption?: string;
  protocols?: string;
  interfaceDetails?: string;
  compatibleBoards?: string[];
  datasheetUrl?: string;
  pinoutSummary?: string;
  arduinoCode?: string;
  esp32Code?: string;
  specs?: ProductSpec[];
  faqs?: ProductFaq[];
  tags?: string[];
  featured: boolean;
  collectionTag?: 'trending' | 'new' | 'bestseller' | 'kit';
  svgFallbackKind?: 'hub' | 'sensor' | 'camera' | 'relay' | 'light' | 'kit' | 'lock' | 'air' | 'pi' | 'stm' | 'gps' | 'pcb' | 'power' | 'servo' | 'ic' | 'display' | 'tool' | 'breadboard' | 'enclosure' | 'drone' | 'car';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Coupon {
  code: string;
  percentOff: number;
  minOrder: number;
  active: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  brand: string;
  modelNumber?: string;
  price: number;
  unitPrice: number;
  imageUrl: string;
  quantity: number;
  stock: number;
}

export interface Order {
  orderId: string;
  userId: string;
  customerName: string;
  customerPhone?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  couponDiscount?: number;
  gstAmount?: number;
  deliveryCharge: number;
  total: number;
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionRef?: string;
  invoiceNumber?: string;
  orderStatus: OrderStatus;
  estimatedDelivery: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryEvent {
  status: OrderStatus;
  location: string;
  note: string;
  timestamp: string;
}

export interface Delivery {
  orderId: string;
  userId: string;
  carrier: string;
  trackingNumber: string;
  currentStatus: OrderStatus;
  currentLocation: string;
  addressSummary: string;
  estimatedDelivery: string;
  events: DeliveryEvent[];
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  roleTarget: 'customer' | 'admin';
  title: string;
  message: string;
  type: 'order' | 'delivery' | 'iot_alert' | 'auth' | 'system';
  orderId?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface IoTReading {
  time: string;
  temperature: number;
  humidity: number;
  airQualityPpm: number;
  distanceCm: number;
}

export interface IoTDevice {
  deviceId: string;
  name: string;
  boardType: 'ESP32' | 'ESP8266' | 'Arduino';
  sensorTypes: string[];
  location: string;
  status: 'online' | 'offline' | 'warning';
  temperature: number;
  humidity: number;
  airQualityPpm: number;
  distanceCm: number;
  motionDetected: boolean;
  gasPpm: number;
  voltage: number;
  signalRssi: number;
  tempLimitHigh: number;
  humidityLimitHigh: number;
  airQualityLimitHigh: number;
  history: IoTReading[];
  updatedAt: string;
}

export interface IoTAlert {
  id: string;
  deviceId: string;
  deviceName: string;
  message: string;
  severity: 'warning' | 'critical';
  timestamp: string;
}

export interface ActivityLog {
  id: string;
  source: string;
  message: string;
  timestamp: string;
}

export interface LearningTutorial {
  id: string;
  title: string;
  track: 'ESP32' | 'Arduino' | 'IoT & Cloud' | 'Robotics' | 'Embedded C';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  readTime: string;
  summary: string;
  pinout: string;
  parts: string[];
  code: string;
}
