import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface Props {
  onDismiss: () => void;
}

export function WelcomeSplash({ onDismiss }: Props) {
  const [fading, setFading] = useState(false);

  const dismiss = () => {
    setFading(true);
    window.setTimeout(onDismiss, 320);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') dismiss();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(dismiss, 3200);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-label="Welcome to NEXORA TECH"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#060D1F] transition-opacity duration-300 no-print ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.08.23_PM_ddaaab47.jpeg"
        alt="NEXORA TECH Electronics Background"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#060D1F] via-[#060D1F]/65 to-[#060D1F]/55" />

      <div className="relative z-10 max-w-xl px-6 text-center space-y-6">
        <div className="mx-auto w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#06B6D4]/70 shadow-2xl">
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.19.03_PM_8b1b6cd9.jpeg"
            alt="NEXORA TECH Logo"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#06B6D4]">
            AI + IoT Electronics Marketplace
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
            NEXORA <span className="text-[#06B6D4]">TECH</span>
          </h1>
          <p className="text-sm sm:text-base text-[#CBD5E1] max-w-md mx-auto">
            Precision microcontrollers, robotics kits, AI project blueprints, and campus delivery.
          </p>
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] hover:bg-[#22D3EE] rounded-lg transition-colors shadow-lg"
        >
          Enter Store
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
