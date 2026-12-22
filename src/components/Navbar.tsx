import { useState } from 'react';
import { Menu, Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import type { AppRoute } from '../types';

interface Props {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onSearchSubmit: (query: string) => void;
  cartCount: number;
  compareCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  userName: string | null;
  isAdmin: boolean;
  onOpenAuth: () => void;
}

const SUB_NAV_ITEMS: Array<{ route: AppRoute; label: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'products', label: 'All Products' },
  { route: 'ai-generator', label: 'AI Project Generator' },
  { route: 'circuit-designer', label: 'Circuit Designer' },
  { route: 'code-generator', label: 'Code Generator' },
  { route: 'learn', label: 'Arduino & ESP32 Projects' },
  { route: 'iot', label: 'IoT Lab' },
  { route: 'offers', label: 'Offers' },
  { route: 'track', label: 'Delivery & Tracking' },
  { route: 'contact', label: 'Contact Us' },
];

export function Navbar({
  route,
  onNavigate,
  onSearchSubmit,
  cartCount,
  darkMode,
  onToggleDarkMode,
  userName,
  isAdmin,
  onOpenAuth,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  const handleNav = (target: AppRoute) => {
    onNavigate(target);
    setMobileOpen(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(headerSearch.trim());
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#060D1F] border-b border-[#172544] no-print">
      {/* Row 1: Amazon-Style Brand + Search + Account/Orders/Cart */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] rounded"
        >
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.19.03_PM_8b1b6cd9.jpeg"
            alt="NEXORA TECH Logo"
            className="w-8 h-8 rounded-lg object-cover border border-[#06B6D4]/40 shrink-0"
          />
          <span className="hidden sm:inline">
            NEXORA <span className="text-[#06B6D4]">TECH</span>
          </span>
        </button>

        {/* Inline AI Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl items-center bg-[#0D1A33] border border-[#243B67] rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-[#06B6D4]">
          <input
            type="text"
            value={headerSearch}
            onChange={(e) => setHeaderSearch(e.target.value)}
            placeholder="Search ESP32, Arduino, sensors, drone kit, or ask for parts..."
            className="w-full px-3.5 py-2 text-sm bg-transparent text-white placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search electronics"
            className="px-4 py-2 bg-[#06B6D4] hover:bg-[#22D3EE] text-[#060D1F] transition-colors shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-2 ml-auto shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#CBD5E1] hover:text-white hover:bg-[#13213F] transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#FBBF24]" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('orders')}
            className="hidden lg:inline-flex items-center px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-[#13213F] rounded-lg whitespace-nowrap"
          >
            My Orders
          </button>

          <button
            type="button"
            onClick={() => (userName ? handleNav(isAdmin ? 'admin' : 'profile') : onOpenAuth())}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#13213F] hover:bg-[#1E3A5F] border border-[#243B67] rounded-lg transition-colors whitespace-nowrap"
          >
            <User className="w-3.5 h-3.5 text-[#06B6D4]" />
            {userName ? (isAdmin ? 'Admin Portal' : userName.split(' ')[0]) : 'My Account'}
          </button>

          <button
            type="button"
            onClick={() => handleNav('cart')}
            aria-label={`Cart with ${cartCount} items`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#060D1F] bg-[#06B6D4] hover:bg-[#22D3EE] rounded-lg transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className="px-1.5 py-0.5 text-[11px] rounded bg-[#060D1F] text-white tabular-nums leading-none">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 text-[#E2E8F0] hover:bg-[#13213F] rounded-lg"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Row 2: Compact Engineering & Store Navigation Strip */}
      <nav
        aria-label="Secondary navigation"
        className="hidden md:block bg-[#0B152B] border-t border-[#172544]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-6 overflow-x-auto text-xs font-medium text-[#CBD5E1]">
          {SUB_NAV_ITEMS.map((item) => {
            const active =
              route === item.route ||
              (item.route === 'products' && route === 'product-detail') ||
              (item.route === 'track' && route === 'delivery');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`h-full border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#06B6D4] text-white'
                    : 'border-transparent hover:text-white hover:border-[#3B82F6]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#172544] bg-[#060D1F] px-4 py-4 space-y-2">
          <form onSubmit={handleSearch} className="flex items-center bg-[#0D1A33] border border-[#243B67] rounded-lg overflow-hidden mb-3">
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search boards, sensors, kits..."
              className="w-full px-3 py-2.5 text-sm bg-transparent text-white placeholder:text-[#64748B] focus:outline-none"
            />
            <button type="submit" className="px-3.5 py-2.5 bg-[#06B6D4] text-[#060D1F]">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {SUB_NAV_ITEMS.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg ${
                route === item.route ? 'bg-[#13213F] text-[#06B6D4]' : 'text-[#CBD5E1] hover:bg-[#0D1A33]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('orders')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#CBD5E1] hover:bg-[#0D1A33] rounded-lg"
          >
            My Orders
          </button>
          <div className="pt-2 border-t border-[#172544]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (userName) handleNav(isAdmin ? 'admin' : 'profile');
                else onOpenAuth();
              }}
              className="w-full px-4 py-2.5 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] rounded-lg hover:bg-[#22D3EE]"
            >
              {userName ? `My Account (${userName.split(' ')[0]})` : 'Sign In / Register'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
