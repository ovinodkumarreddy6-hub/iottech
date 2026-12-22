export function DocsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <header>
        <p className="text-xs font-medium text-[#2563EB] mb-3">NEXORA TECH Documentation · Read Me</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#071124] tracking-tight mb-4">
          Architecture &amp; setup guide
        </h1>
        <p className="text-base text-[#475569] leading-relaxed">
          Complete engineering reference for running, customizing, and streaming real ESP32, ESP8266, or Arduino hardware telemetry into NEXORA TECH.
        </p>
      </header>

      <div className="space-y-8 divide-y divide-[#DCE4F0]">
        <section className="pt-6">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">1. System Architecture</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            The frontend is a responsive React 19 SPA styled with Tailwind CSS v4, Framer Motion, and Recharts. A unified Express server (<code className="font-mono text-xs">server.ts</code>) serves the app, proxies Gemini Interactions API calls (<code className="font-mono text-xs">/api/ai/*</code>) with server-side API key protection, and provides REST telemetry ingestion (<code className="font-mono text-xs">/api/iot/*</code>). Persistent state lives in Cloud Firestore guarded by <code className="font-mono text-xs">firestore.rules</code>.
          </p>
        </section>

        <section className="pt-8">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">2. Firestore Collections</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#475569]">
            <li><code className="font-mono text-xs text-[#071124]">/users/&#123;uid&#125;</code> — Customer profiles, addresses &amp; AI interests</li>
            <li><code className="font-mono text-xs text-[#071124]">/admins/&#123;uid&#125;</code> — Authorized administrator records</li>
            <li><code className="font-mono text-xs text-[#071124]">/categories/&#123;id&#125;</code> — 20 electronics categories</li>
            <li><code className="font-mono text-xs text-[#071124]">/products/&#123;id&#125;</code> — Components, specs, pinouts &amp; code</li>
            <li><code className="font-mono text-xs text-[#071124]">/carts/&#123;uid&#125;</code> — Synced smart shopping carts</li>
            <li><code className="font-mono text-xs text-[#071124]">/wishlists/&#123;uid&#125;</code> — Saved wishlist component IDs</li>
            <li><code className="font-mono text-xs text-[#071124]">/coupons/&#123;code&#125;</code> — Promo codes (NEXORA10, MAKER15, IOTLAB20)</li>
            <li><code className="font-mono text-xs text-[#071124]">/orders/&#123;orderId&#125;</code> — Orders, coupons, GST &amp; invoices</li>
            <li><code className="font-mono text-xs text-[#071124]">/payments/&#123;paymentId&#125;</code> — Atomic payment ledger entries</li>
            <li><code className="font-mono text-xs text-[#071124]">/deliveries/&#123;orderId&#125;</code> — Live 7-stage fulfillment tracking</li>
            <li><code className="font-mono text-xs text-[#071124]">/reviews/&#123;id&#125;</code> — Verified component reviews</li>
            <li><code className="font-mono text-xs text-[#071124]">/notifications/&#123;id&#125;</code> — Order &amp; alert updates</li>
            <li><code className="font-mono text-xs text-[#071124]">/iot_devices/&#123;id&#125;</code> — Admin-managed IoT device configs</li>
          </ul>
        </section>

        <section className="pt-8">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">3. Key Platform Capabilities</h2>
          <ul className="space-y-1.5 text-sm text-[#475569] list-disc pl-5">
            <li><strong>Component Comparison</strong> — Evaluate up to 4 boards or sensors side by side across voltage, current draw, protocols, and compatible boards.</li>
            <li><strong>Electronics Learning Center</strong> — Filterable tutorials (ESP32, Arduino, IoT &amp; Cloud, Robotics, Embedded C) with pinouts and copyable code.</li>
            <li><strong>GST Invoicing &amp; Coupons</strong> — Automatic 18% GST (9% CGST + 9% SGST), free shipping ≥ ₹1,999, promo codes, and printable Tax Invoice modal.</li>
            <li><strong>7-Stage Fulfillment Tracking</strong> — Order Placed → Payment Confirmed → Processing → Packed → Shipped → Out for Delivery → Delivered.</li>
          </ul>
        </section>

        <section className="pt-8">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">4. Customer Login &amp; Admin Seeding</h2>
          <p className="text-sm text-[#475569] leading-relaxed mb-3">
            Customers authenticate via Firebase Phone OTP (<code className="font-mono text-xs">signInWithPhoneNumber</code> + invisible reCAPTCHA) or Google Sign-In. To enable real SMS OTPs, open Firebase Console → Authentication → Sign-in method → Phone and enable it (test numbers can be added for development).
          </p>
          <p className="text-sm text-[#475569] leading-relaxed">
            Once signed in with the authorized administrator account, open <strong>Admin Portal</strong> and click <strong>Seed Catalog to Firestore</strong> to populate all 20 categories, electronics SKUs, and starter coupon codes.
          </p>
        </section>

        <section className="pt-8">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">5. Connecting ESP32 / ESP8266 / Arduino</h2>
          <p className="text-sm text-[#475569] leading-relaxed mb-4">
            Send HTTP POST telemetry JSON to <code className="font-mono text-xs">/api/iot/ingest</code>. Devices automatically register, update rolling charts (temperature, humidity, air quality PPM), raise threshold alerts, and append to the Device Activity Logs.
          </p>
          <pre className="bg-[#060D1F] text-[#CBD5E1] font-mono text-xs rounded-xl p-5 overflow-x-auto leading-relaxed border border-[#172544]">
{`// Example ESP32 HTTPClient multi-sensor payload
HTTPClient http;
http.begin("https://YOUR_APP_URL/api/iot/ingest");
http.addHeader("Content-Type", "application/json");
String payload = "{\\"deviceId\\":\\"esp32-devkit-01\\",\\"temperature\\":24.6,\\"humidity\\":49.3,\\"airQualityPpm\\":412,\\"distanceCm\\":35.2,\\"gasPpm\\":175,\\"motionDetected\\":false}";
int code = http.POST(payload);
http.end();`}
          </pre>
        </section>

        <section className="pt-8">
          <h2 className="font-display text-xl font-bold text-[#071124] mb-3">6. AI Electronics Assistant Endpoints</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-[#475569] list-disc pl-5">
            <li><code className="font-mono text-xs">POST /api/ai/chat</code> — BOM recommendations, pinouts, wiring help, and Arduino/ESP32 code generation</li>
            <li><code className="font-mono text-xs">POST /api/ai/search</code> — Semantic component search across model numbers, voltages, and descriptions</li>
            <li><code className="font-mono text-xs">POST /api/ai/recommendations</code> — Personalized hardware picks from interests, orders, and cart</li>
            <li><code className="font-mono text-xs">POST /api/ai/sales-insights</code> — Admin revenue, inventory balance, and IoT alert analysis</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
