export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <header>
        <p className="text-xs font-medium text-[#2563EB] mb-3">About NEXORA TECH</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#071124] tracking-tight mb-4 [text-wrap:balance]">
          Advanced AI &amp; IoT electronics components marketplace
        </h1>
        <p className="text-base text-[#475569] leading-relaxed">
          NEXORA TECH connects makers, robotics teams, university labs, and embedded engineers with verified microcontrollers, sensors, AI vision boards, motor drivers, and turnkey project kits—backed by an AI Electronics Assistant, a hands-on Learning Center, and live multi-sensor IoT telemetry.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-[#DCE4F0]">
        <div>
          <h2 className="font-display text-lg font-bold text-[#071124] mb-2">20 Specialized Categories</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            From ESP32, ESP8266, Arduino, Raspberry Pi, and STM32 controllers to sensors, LoRa/wireless modules, OLED displays, relays, power rails, GPS/GSM, robotics kits, and advanced capstone bundles.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#071124] mb-2">AI Electronics Assistant</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            Powered by the server-side Gemini Interactions API, the assistant recommends compatible BOMs with live prices, explains pinouts and voltage dividers, writes Arduino/ESP32 starter code, and summarizes revenue and low-stock risks for admins.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#071124] mb-2">Live Multi-Sensor IoT Lab</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            ESP32, ESP8266, and Arduino nodes push temperature, humidity, air quality (PPM), ultrasonic distance (cm), gas, and PIR motion telemetry to our REST ingestion endpoint with configurable threshold alerts and activity logs.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#071124] mb-2">GST Billing &amp; 7-Stage Tracking</h2>
          <p className="text-sm text-[#475569] leading-relaxed">
            Orders are stored atomically in Cloud Firestore alongside payment records, printable 18% GST tax invoices, coupon codes, and real-time 7-stage fulfillment checkpoints from Order Placed through Delivered.
          </p>
        </div>
      </section>
    </div>
  );
}
