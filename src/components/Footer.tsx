import type { AppRoute } from '../types';

interface Props {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: Props) {
  return (
    <footer className="bg-[#060D1F] text-[#CBD5E1] border-t border-[#172544] mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.19.03_PM_8b1b6cd9.jpeg"
                alt="NEXORA TECH Logo"
                className="w-8 h-8 rounded-lg object-cover border border-[#06B6D4]/40 shrink-0"
              />
              <h2 className="font-display text-lg font-extrabold text-white tracking-tight">
                NEXORA <span className="text-[#06B6D4]">TECH</span>
              </h2>
            </div>
            <p className="text-sm text-[#94A3B8] leading-relaxed max-w-xs">
              Advanced AI and IoT electronics marketplace supplying ESP32, Arduino, Raspberry Pi, STM32, sensors, robotics kits, and live cloud telemetry.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Marketplace</h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><button type="button" onClick={() => onNavigate('ai-generator')} className="hover:text-white transition-colors">AI Project Generator</button></li>
              <li><button type="button" onClick={() => onNavigate('circuit-designer')} className="hover:text-white transition-colors">Circuit Designer</button></li>
              <li><button type="button" onClick={() => onNavigate('code-generator')} className="hover:text-white transition-colors">Code Generator</button></li>
              <li><button type="button" onClick={() => onNavigate('offers')} className="hover:text-white transition-colors">Offers &amp; Coupons</button></li>
              <li><button type="button" onClick={() => onNavigate('products')} className="hover:text-white transition-colors">Components &amp; Kits</button></li>
              <li><button type="button" onClick={() => onNavigate('cart')} className="hover:text-white transition-colors">Shopping Cart</button></li>
              <li><button type="button" onClick={() => onNavigate('track')} className="hover:text-white transition-colors">Delivery &amp; Tracking</button></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Engineering</h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><button type="button" onClick={() => onNavigate('learn')} className="hover:text-white transition-colors">Arduino &amp; ESP32 Projects</button></li>
              <li><button type="button" onClick={() => onNavigate('compare')} className="hover:text-white transition-colors">Compare Components</button></li>
              <li><button type="button" onClick={() => onNavigate('orders')} className="hover:text-white transition-colors">Orders &amp; GST Invoices</button></li>
              <li><button type="button" onClick={() => onNavigate('iot')} className="hover:text-white transition-colors">IoT Monitoring Lab</button></li>
              <li><button type="button" onClick={() => onNavigate('admin')} className="hover:text-white transition-colors">Admin Portal</button></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Company &amp; Support</h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors">About Us</button></li>
              <li><button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">Contact Engineering Desk</button></li>
              <li><button type="button" onClick={() => onNavigate('docs')} className="hover:text-white transition-colors">Security &amp; Firestore Rules</button></li>
              <li><a href="mailto:support@nexoratech.example" className="hover:text-white transition-colors">support@nexoratech.example</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#172544] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} NEXORA TECH Electronics Marketplace. GST-ready hardware invoicing.</p>
          <div className="flex items-center gap-4 text-[#94A3B8]">
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a>
            <span aria-hidden="true">·</span>
            <a href="https://x.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">X</a>
            <span aria-hidden="true">·</span>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">LinkedIn</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
