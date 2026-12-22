import { useEffect, useRef, useState } from 'react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
} from 'firebase/auth';
import { X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: (displayNameHint?: string) => void;
}

declare global {
  interface Window {
    kovaRecaptchaVerifier?: RecaptchaVerifier;
  }
}

export function AuthModal({ open, onClose, onSuccess }: Props) {
  const [mode, setMode] = useState<'phone' | 'google'>('phone');
  const [phone, setPhone] = useState('+91');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setError('');
      setNotice('');
    }
  }, [open]);

  if (!open) return null;

  const ensureRecaptcha = () => {
    if (!recaptchaContainerRef.current) return null;
    if (window.kovaRecaptchaVerifier) {
      window.kovaRecaptchaVerifier.clear();
      window.kovaRecaptchaVerifier = undefined;
    }
    const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
      size: 'invisible',
    });
    window.kovaRecaptchaVerifier = verifier;
    return verifier;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      setError('Enter a valid phone number in international format (e.g. +919876543210).');
      return;
    }
    if (!fullName.trim()) {
      setError('Please enter your name so we can personalize your account.');
      return;
    }

    setLoading(true);
    try {
      const verifier = ensureRecaptcha();
      if (!verifier) {
        setError('Unable to initialize reCAPTCHA. Please try again.');
        return;
      }
      const result = await signInWithPhoneNumber(auth, cleanPhone, verifier);
      setConfirmation(result);
      setNotice(`Verification OTP sent to ${cleanPhone}.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Phone Authentication is not enabled yet in Firebase Console. Enable Sign-in method > Phone (with test numbers if needed), or continue with Google Sign-In below.'
        );
      } else if (code === 'auth/invalid-phone-number') {
        setError('That phone number format looks invalid. Include your country code, e.g. +919876543210.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many OTP requests. Please wait a moment and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to send verification code.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation) return;
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP code.');
      return;
    }
    setLoading(true);
    try {
      await confirmation.confirm(otp.trim());
      onSuccess(fullName.trim());
      onClose();
    } catch {
      setError('Invalid or expired OTP code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setError(msg.includes('popup-closed') ? 'Sign-in popup was closed before completing.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-xl font-bold text-[#0F172A] mb-1">
          Sign in to Kova Smart
        </h2>
        <p className="text-sm text-[#64748B] mb-6">
          Use your mobile number with OTP verification or Google for customer and admin access.
        </p>

        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('phone');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'phone' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            Phone OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('google');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'google' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            Google Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-4 p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF]">
            {notice}
          </div>
        )}

        {mode === 'phone' ? (
          confirmation ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="otp-code" className="block text-xs font-medium text-[#334155] mb-1.5">
                  6-digit OTP Code
                </label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Continue'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setOtp('');
                  setNotice('');
                }}
                className="w-full py-2 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
              >
                Change phone number
              </button>
            </form>
          ) : (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-[#334155] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Sharma"
                  maxLength={100}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  required
                />
              </div>
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-[#334155] mb-1.5">
                  Mobile Number (with country code)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  maxLength={20}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>
              <div className="pt-2 border-t border-[#F1F5F9] text-center">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Or sign in instantly with Google
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[#475569] leading-relaxed">
              Sign in with Google to save your cart, track orders across devices, or open the Admin Dashboard with your authorized account.
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-[#2563EB] transition-colors disabled:opacity-60"
            >
              {loading ? 'Connecting...' : 'Continue with Google'}
            </button>
          </div>
        )}

        <div ref={recaptchaContainerRef} />
      </div>
    </div>
  );
}
