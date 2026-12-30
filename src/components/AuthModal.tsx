import { AlertCircle, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { TRAVEL_STYLES } from '../data/destinations';
import { apiRequest } from '../lib/api';
import type { Language, UserProfile } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  onAuthenticated: (token: string, user: UserProfile) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AuthModal({
  open,
  onClose,
  language,
  onAuthenticated,
  onNotify,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [homeCity, setHomeCity] = useState('Bengaluru');
  const [preferredStyle, setPreferredStyle] = useState('Cultural');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email: email.trim(), password }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              homeCity: homeCity.trim() || 'Bengaluru',
              preferredStyle,
              preferredLanguage: language,
            };

      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      onAuthenticated(res.token, res.user);
      onNotify(
        'success',
        mode === 'login' ? `Welcome back, ${res.user.name}.` : `Account created for ${res.user.name}.`
      );
      setPassword('');
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B2C]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Sign in' : 'Create account'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-[#102A43] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">
              {mode === 'login' ? 'Sign in to TravelMate AI' : 'Create Your Account'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Save itineraries, share links, and keep your travel history.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#102A43] mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Aarav Sharma"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#102A43] mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="auth-pass" className="block text-xs font-semibold text-[#102A43] mb-1">
              Password
            </label>
            <input
              id="auth-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-city" className="block text-xs font-semibold text-[#102A43] mb-1">
                  Home City
                </label>
                <input
                  id="auth-city"
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label htmlFor="auth-style" className="block text-xs font-semibold text-[#102A43] mb-1">
                  Preferred Style
                </label>
                <select
                  id="auth-style"
                  value={preferredStyle}
                  onChange={(e) => setPreferredStyle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-[#102A43] bg-white focus:outline-none focus:border-[#38BDF8]"
                >
                  {TRAVEL_STYLES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#FF9F43] to-[#E58122] hover:brightness-105 disabled:opacity-70 transition-all cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>

          <p className="text-[11px] text-slate-500 text-center pt-1">
            Accounts are stored securely in the local SQLite database with salted scrypt password hashing.
          </p>
        </form>
      </div>
    </div>
  );
}
