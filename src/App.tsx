import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  Address,
  AppRoute,
  CartItem,
  Category,
  Coupon,
  DeliverySpeed,
  LiveCoordinates,
  LocalOrderSnapshot,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  UserProfile,
} from './types';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FREE_DELIVERY_THRESHOLD,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  STANDARD_DELIVERY_CHARGE,
} from './data/catalog';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { WelcomeSplash } from './components/WelcomeSplash';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { LearningCenterPage } from './pages/LearningCenterPage';
import { ComparePage } from './pages/ComparePage';
import { OrdersPage } from './pages/OrdersPage';
import { TrackDeliveryPage } from './pages/TrackDeliveryPage';
import { ProfilePage } from './pages/ProfilePage';
import { IoTMonitorPage } from './pages/IoTMonitorPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AiGeneratorPage } from './pages/AiGeneratorPage';
import { CircuitDesignerPage } from './pages/CircuitDesignerPage';
import { CodeGeneratorPage } from './pages/CodeGeneratorPage';
import { OffersPage } from './pages/OffersPage';
import { CartPage } from './pages/CartPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { AboutPage } from './pages/AboutPage';
import { DocsPage } from './pages/DocsPage';
import { ContactPage } from './pages/ContactPage';

const LOCAL_CART_KEY = 'nexora_tech_guest_cart_v1';
const LOCAL_WISHLIST_KEY = 'nexora_tech_wishlist_v1';
const LOCAL_COMPARE_KEY = 'nexora_tech_compare_v1';
const LOCAL_RECENT_KEY = 'nexora_tech_recent_v1';
const LOCAL_THEME_KEY = 'nexora_tech_dark_mode_v1';
const LOCAL_ORDER_KEY = 'nexora_tech_last_order_v1';

function estimatedDeliveryString(): string {
  const date = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function readLocalIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function sanitizeProductForFirestore(product: Product): Record<string, unknown> {
  const { svgFallbackKind: _svg, collectionTag: _col, ...rest } = product;
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

function AppInner() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [pendingNameHint, setPendingNameHint] = useState<string | undefined>(undefined);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchSeed, setSearchSeed] = useState('');
  const [categorySeed, setCategorySeed] = useState('All');
  const [trackOrderId, setTrackOrderId] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readLocalIds(LOCAL_WISHLIST_KEY));
  const [compareIds, setCompareIds] = useState<string[]>(() => readLocalIds(LOCAL_COMPARE_KEY).slice(0, 4));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => readLocalIds(LOCAL_RECENT_KEY).slice(0, 6));

  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('nexora_splash_seen_v1') !== '1';
    } catch {
      return true;
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_THEME_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [activeLocalOrder, setActiveLocalOrder] = useState<LocalOrderSnapshot | null>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_ORDER_KEY);
      return raw ? (JSON.parse(raw) as LocalOrderSnapshot) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(LOCAL_THEME_KEY, String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  const navigate = (target: AppRoute) => {
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load public catalog from Firestore once (falls back seamlessly to INITIAL_PRODUCTS / INITIAL_CATEGORIES)
  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const [prodSnap, catSnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), limit(100))),
          getDocs(query(collection(db, 'categories'), limit(30))),
        ]);
        if (!prodSnap.empty) {
          setProducts(prodSnap.docs.map((d) => d.data() as Product));
        }
        if (!catSnap.empty) {
          setCategories(catSnap.docs.map((d) => d.data() as Category));
        }
      } catch {
        // Use curated NEXORA TECH catalog until seeded
      }
    };
    loadCatalog();
  }, []);

  // Auth listener + profile/cart/wishlist hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setUserProfile(null);
        setOrders([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      const bootstrapMatch =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      let adminFlag = bootstrapMatch;
      if (!adminFlag) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          adminFlag = adminSnap.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);

      // Load or create customer profile
      const profileRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          const newProfile = {
            uid: firebaseUser.uid,
            name: pendingNameHint || firebaseUser.displayName || 'Engineer',
            phone: firebaseUser.phoneNumber || '',
            email: firebaseUser.email || '',
            authMethod: firebaseUser.phoneNumber ? 'phone' : 'google',
            addresses: [],
            interests: ['ESP32 Development Boards', 'Sensors and Modules'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, newProfile);
          setUserProfile(newProfile as unknown as UserProfile);
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
        } catch {
          // logged
        }
      }

      // Load persisted cart
      try {
        const cartSnap = await getDoc(doc(db, 'carts', firebaseUser.uid));
        if (cartSnap.exists()) {
          const remoteItems = (cartSnap.data()?.items || []) as CartItem[];
          if (remoteItems.length > 0) setCart(remoteItems);
        }
      } catch {
        // Keep local cart
      }

      // Load persisted wishlist
      try {
        const wishSnap = await getDoc(doc(db, 'wishlists', firebaseUser.uid));
        if (wishSnap.exists()) {
          const remoteIds = (wishSnap.data()?.productIds || []) as string[];
          if (remoteIds.length > 0) {
            setWishlistIds(remoteIds);
            localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(remoteIds));
          }
        }
      } catch {
        // Keep local wishlist
      }

      // Load admin coupons list if admin
      if (adminFlag) {
        try {
          const couponSnap = await getDocs(query(collection(db, 'coupons'), limit(30)));
          if (!couponSnap.empty) {
            setCoupons(couponSnap.docs.map((d) => d.data() as Coupon));
          }
        } catch {
          // Keep default coupons
        }
      }

      setAuthReady(true);
    });
    return unsub;
  }, [pendingNameHint]);

  // Live Orders & Notifications listeners gated on auth
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), limit(60))
      : query(collection(db, 'orders'), where('userId', '==', uid), limit(30));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Order);
        list.sort((a, b) => (b.orderId > a.orderId ? 1 : -1));
        setOrders(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch {
          // logged
        }
      }
    );

    const notifQuery = isAdmin
      ? query(collection(db, 'notifications'), limit(30))
      : query(collection(db, 'notifications'), where('userId', '==', uid), limit(20));

    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(snap.docs.map((d) => d.data() as NotificationItem));
      },
      () => {
        // non-blocking
      }
    );

    return () => {
      unsubOrders();
      unsubNotifs();
    };
  }, [authReady, uid, isAdmin]);

  // Persist cart
  const persistCart = async (next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    if (user?.uid) {
      try {
        await setDoc(doc(db, 'carts', user.uid), {
          userId: user.uid,
          items: next.slice(0, 30),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // keep local cart responsive
      }
    }
  };

  // Wishlist toggle (localStorage + /wishlists/{uid})
  const handleToggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    const next = exists
      ? wishlistIds.filter((id) => id !== productId)
      : [productId, ...wishlistIds].slice(0, 50);
    setWishlistIds(next);
    try {
      localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
    if (user?.uid) {
      try {
        await setDoc(doc(db, 'wishlists', user.uid), {
          userId: user.uid,
          productIds: next,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // keep local wishlist responsive
      }
    }
  };

  // Component Comparison toggle (max 4)
  const handleToggleCompare = (productId: string) => {
    const exists = compareIds.includes(productId);
    if (exists) {
      const next = compareIds.filter((id) => id !== productId);
      setCompareIds(next);
      localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
      showToast('Removed from comparison.');
      return;
    }
    if (compareIds.length >= 4) {
      showToast('You can compare up to 4 components at a time.');
      return;
    }
    const next = [...compareIds, productId];
    setCompareIds(next);
    localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
    showToast(`Added to compare (${next.length}/4).`);
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    localStorage.removeItem(LOCAL_COMPARE_KEY);
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    if (product.stock <= 0) return;
    const unitPrice =
      product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;
    const existing = cart.find((item) => item.productId === product.id);
    const next = existing
      ? cart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + qty) }
            : item
        )
      : [
          ...cart,
          {
            productId: product.id,
            name: product.name,
            brand: product.brand,
            modelNumber: product.modelNumber,
            price: product.price,
            unitPrice,
            imageUrl: product.imageUrl,
            quantity: Math.min(product.stock, qty),
            stock: product.stock,
          },
        ];
    persistCart(next);
    showToast(`Added ${product.name} to cart.`);
  };

  const handleAddManyToCart = (list: Product[]) => {
    let next = [...cart];
    let added = 0;
    for (const product of list) {
      if (product.stock <= 0) continue;
      const unitPrice =
        product.discountPrice && product.discountPrice < product.price
          ? product.discountPrice
          : product.price;
      const existing = next.find((item) => item.productId === product.id);
      if (existing) {
        next = next.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
            : item
        );
      } else {
        next.push({
          productId: product.id,
          name: product.name,
          brand: product.brand,
          modelNumber: product.modelNumber,
          price: product.price,
          unitPrice,
          imageUrl: product.imageUrl,
          quantity: 1,
          stock: product.stock,
        });
      }
      added += 1;
    }
    if (added > 0) {
      persistCart(next);
      showToast(`Added ${added} blueprint parts to cart.`);
    }
  };

  const handleBuyNow = (product: Product, qty = 1) => {
    handleAddToCart(product, qty);
    navigate('cart');
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    const next = cart
      .map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(item.stock, item.quantity + delta) }
          : item
      )
      .filter((item) => item.quantity > 0);
    persistCart(next);
  };

  const handleRemoveCartItem = (productId: string) => {
    persistCart(cart.filter((item) => item.productId !== productId));
  };

  const handlePlaceOrder = async (payload: {
    address: Address;
    paymentMethod: PaymentMethod;
    upiId?: string;
    couponCode?: string;
    couponDiscount: number;
    gstAmount: number;
  }): Promise<string> => {
    if (!user) throw new Error('Please sign in before placing an order.');
    const suffix = Date.now().toString().slice(-6);
    const orderId = `NEX-${suffix}`;
    const paymentId = `PAY-${suffix}`;
    const invoiceNumber = `INV-NX-${new Date().getFullYear()}-${suffix}`;

    const subtotal = cart.reduce((s, item) => s + item.price * item.quantity, 0);
    const discountedSubtotal = cart.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
    const discount = Math.max(0, subtotal - discountedSubtotal);
    const taxableAmount = Math.max(0, discountedSubtotal - payload.couponDiscount);
    const deliveryCharge =
      taxableAmount === 0 || taxableAmount >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
    const total = taxableAmount + payload.gstAmount + deliveryCharge;
    const estDelivery = estimatedDeliveryString();

    const transactionRef =
      payload.paymentMethod === 'cod'
        ? 'COD-PENDING'
        : payload.paymentMethod === 'upi'
        ? `UPI-${payload.upiId || 'REF'}-${Date.now().toString().slice(-4)}`
        : `RZP-${suffix}`;
    const paymentStatus = payload.paymentMethod === 'cod' ? 'pending' : 'paid';
    const initialStatus: OrderStatus =
      payload.paymentMethod === 'cod' ? 'order_placed' : 'payment_confirmed';
    const timestampStr = new Date().toLocaleString('en-IN');

    const orderDoc: Record<string, unknown> = {
      orderId,
      userId: user.uid,
      customerName: payload.address.recipient,
      customerPhone: payload.address.phone,
      items: cart.slice(0, 30).map((item) => {
        const cleanItem: Record<string, unknown> = { ...item };
        if (cleanItem.modelNumber === undefined) delete cleanItem.modelNumber;
        return cleanItem;
      }),
      subtotal,
      discount,
      couponDiscount: payload.couponDiscount,
      gstAmount: payload.gstAmount,
      deliveryCharge,
      total,
      shippingAddress: payload.address,
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      transactionRef,
      invoiceNumber,
      orderStatus: initialStatus,
      estimatedDelivery: estDelivery,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.couponCode) {
      orderDoc.couponCode = payload.couponCode;
    }

    const initialEvents =
      initialStatus === 'payment_confirmed'
        ? [
            {
              status: 'order_placed',
              location: 'NEXORA Bengaluru Hub',
              note: 'Order received and queued for fulfillment',
              timestamp: timestampStr,
            },
            {
              status: 'payment_confirmed',
              location: 'Payment Gateway',
              note: `Verified ${payload.paymentMethod.toUpperCase()} payment (${transactionRef})`,
              timestamp: timestampStr,
            },
          ]
        : [
            {
              status: 'order_placed',
              location: 'NEXORA Bengaluru Hub',
              note: 'Cash on Delivery order placed successfully',
              timestamp: timestampStr,
            },
          ];

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderDoc);

    batch.set(doc(db, 'payments', paymentId), {
      paymentId,
      orderId,
      userId: user.uid,
      amount: total,
      method: payload.paymentMethod,
      status: paymentStatus,
      reference: transactionRef,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'deliveries', orderId), {
      orderId,
      userId: user.uid,
      carrier: 'NEXORA Express Logistics',
      trackingNumber: `NX${suffix}IN`,
      currentStatus: initialStatus,
      currentLocation: 'NEXORA Bengaluru Hub',
      addressSummary: `${payload.address.line1}, ${payload.address.city}, ${payload.address.state} ${payload.address.postalCode}`,
      estimatedDelivery: estDelivery,
      events: initialEvents,
      updatedAt: serverTimestamp(),
    });

    const notifId = `notif-${Date.now()}`;
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: user.uid,
      roleTarget: 'customer',
      title: `Order ${orderId} placed`,
      message: `Total ₹${total.toLocaleString('en-IN')} incl. GST. Invoice ${invoiceNumber} ready. ETA: ${estDelivery}.`,
      type: 'order',
      orderId,
      read: false,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
    }

    await persistCart([]);
    showToast(`Order ${orderId} placed successfully.`);
    return orderId;
  };

  const handlePlaceDeliveryOrder = async (payload: {
    customerName: string;
    phone: string;
    email: string;
    deliveryNote: string;
    line1: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    landmark: string;
    coordinates: LiveCoordinates;
    deliverySpeed: DeliverySpeed;
    paymentMethod: PaymentMethod;
    deliveryCharge: number;
    couponDiscount: number;
    gstAmount: number;
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const orderId = `NEX-${suffix}`;
    const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const taxable = Math.max(0, subtotal - payload.couponDiscount);
    const total = taxable + payload.gstAmount + payload.deliveryCharge;
    const daysAhead = payload.deliverySpeed === 'pickup' ? 1 : payload.deliverySpeed === 'express' ? 2 : 4;
    const estDelivery = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const addressText = [payload.line1, payload.street, payload.landmark, payload.city, payload.state, payload.postalCode]
      .filter(Boolean)
      .join(', ');

    const snapshot: LocalOrderSnapshot = {
      orderId,
      customerName: payload.customerName,
      phone: payload.phone,
      email: payload.email,
      addressText,
      coordinates: payload.coordinates,
      deliverySpeed: payload.deliverySpeed,
      paymentMethod: payload.paymentMethod,
      deliveryNote: payload.deliveryNote,
      items: [...cart],
      subtotal,
      couponCode: appliedCoupon?.code,
      couponDiscount: payload.couponDiscount,
      gstAmount: payload.gstAmount,
      deliveryCharge: payload.deliveryCharge,
      total,
      estimatedDelivery: estDelivery,
      currentStepIndex: 0,
      createdAt: new Date().toISOString(),
    };

    setActiveLocalOrder(snapshot);
    try {
      localStorage.setItem(LOCAL_ORDER_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore
    }

    // Also persist to Firestore when signed in (map 'card' -> 'razorpay' for rule compatibility)
    if (user) {
      const firestoreMethod: PaymentMethod = payload.paymentMethod === 'card' ? 'razorpay' : payload.paymentMethod;
      try {
        await handlePlaceOrder({
          address: {
            id: `addr-${suffix}`,
            label: payload.deliverySpeed === 'pickup' ? 'Pickup' : 'Pinned Drop-Off',
            recipient: payload.customerName,
            phone: payload.phone,
            line1: addressText,
            city: payload.city,
            state: payload.state,
            postalCode: payload.postalCode,
          },
          paymentMethod: firestoreMethod,
          couponCode: appliedCoupon?.code,
          couponDiscount: payload.couponDiscount,
          gstAmount: payload.gstAmount,
        });
      } catch {
        // Keep local snapshot working seamlessly
        await persistCart([]);
      }
    } else {
      await persistCart([]);
    }

    setAppliedCoupon(null);
    setTrackOrderId(orderId);
    navigate('track');
    showToast(`Order ${orderId} confirmed!`);
  };

  const handleAdvanceLocalOrder = () => {
    setActiveLocalOrder((prev) => {
      if (!prev || prev.currentStepIndex >= 3) return prev;
      const next = { ...prev, currentStepIndex: prev.currentStepIndex + 1 };
      try {
        localStorage.setItem(LOCAL_ORDER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        orderStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'deliveries', orderId), {
        currentStatus: 'cancelled',
        currentLocation: 'Cancelled by customer',
        events: [
          {
            status: 'cancelled',
            location: 'Customer Portal',
            note: 'Order cancelled before packing completion',
            timestamp: new Date().toLocaleString('en-IN'),
          },
        ],
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(`Order ${orderId} cancelled.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const locationMap: Record<OrderStatus, string> = {
      order_placed: 'NEXORA Bengaluru Hub',
      payment_confirmed: 'Payment Verification Desk',
      confirmed: 'NEXORA Bengaluru Hub',
      processing: 'ESD Component Allocation Desk',
      packed: 'Anti-Static Packing Bay',
      shipped: 'Regional Air/Surface Transit',
      out_for_delivery: 'Local Delivery Courier',
      delivered: 'Delivered to Recipient',
      cancelled: 'Cancelled by Admin',
    };
    try {
      const existingDelivery = await getDoc(doc(db, 'deliveries', orderId));
      const priorEvents = existingDelivery.exists()
        ? ((existingDelivery.data()?.events || []) as Array<Record<string, string>>)
        : [];
      const nextEvents = [
        ...priorEvents,
        {
          status,
          location: locationMap[status],
          note: `Status updated to ${status.replace(/_/g, ' ')}`,
          timestamp: new Date().toLocaleString('en-IN'),
        },
      ].slice(-14);

      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        orderStatus: status,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'deliveries', orderId), {
        currentStatus: status,
        currentLocation: locationMap[status],
        events: nextEvents,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(`Order ${orderId} updated to ${status.replace(/_/g, ' ')}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleSaveProfile = async (updates: {
    name: string;
    phone: string;
    addresses: Address[];
    interests: string[];
  }) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: updates.name,
        phone: updates.phone,
        addresses: updates.addresses,
        interests: updates.interests,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      showToast('Profile updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch {
      // non-blocking
    }
  };

  // Admin Catalog & Coupon Operations
  const handleSeedCatalog = async () => {
    const batch = writeBatch(db);
    for (const cat of INITIAL_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        ...cat,
        createdAt: serverTimestamp(),
      });
    }
    for (const prod of INITIAL_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), {
        ...sanitizeProductForFirestore(prod),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const coupon of INITIAL_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.code), {
        ...coupon,
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      setCategories(INITIAL_CATEGORIES);
      setProducts(INITIAL_PRODUCTS);
      setCoupons(INITIAL_COUPONS);
      showToast('Catalog, 20 categories & coupons seeded.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const handleSaveProduct = async (product: Product) => {
    const clean = sanitizeProductForFirestore(product);
    const ref = doc(db, 'products', product.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev];
    });
  };

  const handleDeleteProduct = async (productId: string) => {
    await deleteDoc(doc(db, 'products', productId));
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Product removed.');
  };

  const handleSaveCategory = async (category: Category) => {
    await setDoc(doc(db, 'categories', category.id), {
      ...category,
      createdAt: serverTimestamp(),
    });
    setCategories((prev) => [...prev, category]);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    await deleteDoc(doc(db, 'categories', categoryId));
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    showToast('Category removed.');
  };

  const handleSaveCoupon = async (coupon: Coupon) => {
    const ref = doc(db, 'coupons', coupon.code);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        percentOff: coupon.percentOff,
        minOrder: coupon.minOrder,
        active: coupon.active,
      });
    } else {
      await setDoc(ref, {
        code: coupon.code,
        percentOff: coupon.percentOff,
        minOrder: coupon.minOrder,
        active: coupon.active,
        createdAt: serverTimestamp(),
      });
    }
    setCoupons((prev) => {
      const exists = prev.some((c) => c.code === coupon.code);
      return exists ? prev.map((c) => (c.code === coupon.code ? coupon : c)) : [coupon, ...prev];
    });
  };

  const handleDeleteCoupon = async (code: string) => {
    await deleteDoc(doc(db, 'coupons', code));
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    showToast(`Coupon ${code} removed.`);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('home');
    showToast('Signed out.');
  };

  const openProduct = (product: Product) => {
    setSelectedProduct(product);
    const nextRecent = [product.id, ...recentlyViewedIds.filter((id) => id !== product.id)].slice(0, 6);
    setRecentlyViewedIds(nextRecent);
    try {
      localStorage.setItem(LOCAL_RECENT_KEY, JSON.stringify(nextRecent));
    } catch {
      // ignore
    }
    navigate('product-detail');
  };

  const openTrackOrder = (orderId: string) => {
    setTrackOrderId(orderId);
    navigate('track');
  };

  const totalCartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const compareProducts = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  const wishlistProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] dark:bg-[#060D1F] text-[#071124] dark:text-[#E2E8F0] transition-colors">
      <Navbar
        route={route}
        onNavigate={navigate}
        onSearchSubmit={(q) => {
          setSearchSeed(q);
          setCategorySeed('All');
          navigate('products');
        }}
        cartCount={totalCartCount}
        compareCount={compareProducts.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        userName={userProfile?.name || user?.displayName || null}
        isAdmin={isAdmin}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            products={products}
            categories={categories}
            recentlyViewedIds={recentlyViewedIds}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            userInterests={userProfile?.interests || []}
            recentOrderNames={orders.flatMap((o) => o.items.map((i) => i.name)).slice(0, 5)}
            cartProductNames={cart.map((c) => c.name)}
            onNavigate={navigate}
            onSelectProduct={openProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onSelectCategory={(categoryName) => {
              setCategorySeed(categoryName);
              setSearchSeed('');
              navigate('products');
            }}
            onSearchSubmit={(q) => {
              setSearchSeed(q);
              setCategorySeed('All');
              navigate('products');
            }}
          />
        )}

        {route === 'ai-generator' && (
          <AiGeneratorPage
            products={products}
            onAddToCart={handleAddToCart}
            onAddManyToCart={handleAddManyToCart}
            onSelectProduct={openProduct}
          />
        )}

        {route === 'circuit-designer' && (
          <CircuitDesignerPage onNotify={showToast} />
        )}

        {route === 'code-generator' && (
          <CodeGeneratorPage onNotify={showToast} />
        )}

        {route === 'offers' && (
          <OffersPage
            coupons={coupons}
            products={products}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onSelectProduct={openProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onNotify={showToast}
          />
        )}

        {route === 'products' && (
          <ProductsPage
            products={products}
            categories={categories}
            initialSearch={searchSeed}
            initialCategory={categorySeed}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onSelectProduct={openProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {route === 'cart' && (
          <CartPage
            items={cart}
            coupons={coupons}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onProceedToDelivery={() => navigate('delivery')}
            onBrowseCatalog={() => navigate('products')}
          />
        )}

        {route === 'delivery' && (
          <DeliveryPage
            items={cart}
            appliedCoupon={appliedCoupon}
            userProfile={userProfile}
            onBackToCart={() => navigate('cart')}
            onPlaceOrder={handlePlaceDeliveryOrder}
          />
        )}

        {route === 'product-detail' && selectedProduct && (
          <ProductDetailPage
            product={selectedProduct}
            allProducts={products}
            wishlisted={wishlistIds.includes(selectedProduct.id)}
            compared={compareIds.includes(selectedProduct.id)}
            onBack={() => navigate('products')}
            onSelectProduct={openProduct}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            currentUserId={user?.uid || null}
            currentUserName={userProfile?.name || user?.displayName || null}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {route === 'learn' && (
          <LearningCenterPage
            onFindPart={(q) => {
              setSearchSeed(q);
              setCategorySeed('All');
              navigate('products');
            }}
          />
        )}

        {route === 'compare' && (
          <ComparePage
            products={compareProducts}
            onRemove={handleToggleCompare}
            onClearAll={handleClearCompare}
            onAddToCart={handleAddToCart}
            onSelectProduct={openProduct}
            onBrowseCatalog={() => navigate('products')}
          />
        )}

        {route === 'orders' && (
          <OrdersPage
            orders={orders}
            isAuthenticated={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onTrackOrder={openTrackOrder}
            onCancelOrder={handleCancelOrder}
            onShopNow={() => navigate('products')}
          />
        )}

        {route === 'track' && (
          <TrackDeliveryPage
            initialOrderId={trackOrderId}
            orders={orders}
            localOrder={activeLocalOrder}
            onAdvanceLocalOrder={handleAdvanceLocalOrder}
            isAuthenticated={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {route === 'profile' && (
          <ProfilePage
            profile={userProfile}
            categories={categories}
            orders={orders}
            wishlistProducts={wishlistProducts}
            notifications={notifications}
            isAuthenticated={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSaveProfile={handleSaveProfile}
            onMarkNotificationRead={handleMarkNotificationRead}
            onRemoveWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onSelectProduct={openProduct}
            onSignOut={handleSignOut}
            onTrackOrder={openTrackOrder}
          />
        )}

        {route === 'iot' && <IoTMonitorPage />}

        {route === 'admin' && (
          <AdminDashboardPage
            isAuthenticated={Boolean(user)}
            isAdmin={isAdmin}
            userEmail={user?.email || user?.phoneNumber || null}
            onRequireAuth={() => setAuthModalOpen(true)}
            products={products}
            categories={categories}
            coupons={coupons}
            orders={orders}
            onSeedCatalog={handleSeedCatalog}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onNavigateIoT={() => navigate('iot')}
          />
        )}

        {route === 'about' && <AboutPage />}
        {route === 'docs' && <DocsPage />}
        {route === 'contact' && <ContactPage />}
      </main>

      <Footer onNavigate={navigate} />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(hint) => {
          if (hint) setPendingNameHint(hint);
          showToast('Signed in successfully.');
        }}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        coupons={coupons}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        userProfile={userProfile}
        isAuthenticated={Boolean(user)}
        onRequireAuth={() => {
          setCartOpen(false);
          setAuthModalOpen(true);
        }}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={openTrackOrder}
      />

      <AiAssistantDrawer
        products={products}
        userContext={
          userProfile
            ? `Customer: ${userProfile.name}. Interests: ${(userProfile.interests || []).join(', ')}. Cart items: ${cart.length}.`
            : undefined
        }
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-semibold text-white bg-[#060D1F] border border-[#172544] rounded-lg shadow-lg whitespace-nowrap no-print"
        >
          {toast}
        </div>
      )}

      {showSplash && (
        <WelcomeSplash
          onDismiss={() => {
            setShowSplash(false);
            try {
              sessionStorage.setItem('nexora_splash_seen_v1', '1');
            } catch {
              // ignore
            }
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
