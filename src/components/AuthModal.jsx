import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { IngredoLogo } from './IngredoLogo';
import {
  X,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Utensils,
  ChefHat,
  Camera,
  Refrigerator,
  Mic
} from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const {
    login,
    loginWithGoogle,
    register,
    verifyOtp,
    resendOtp,
    forgotPassword,
    resetPassword
  } = useAuth();

  const [mode, setMode] = useState('signin');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('home_cook');

  const [otpBoxes, setOtpBoxes] = useState(['', '', '', '', '', '']);
  const otpInputRefs = useRef([]);

  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [countdown]);

  if (!isOpen) return null;

  const startCooldown = (seconds = 45) => {
    setCountdown(seconds);
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setRole('home_cook');
    setOtpBoxes(['', '', '', '', '', '']);
    setError('');
    setSuccessMsg('');
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    setMode('signin');
    onClose();
  };

  const switchTo = (targetMode) => {
    setError('');
    setSuccessMsg('');
    setMode(targetMode);
  };

  const handleOtpChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    const newBoxes = [...otpBoxes];

    if (!cleaned) {
      newBoxes[index] = '';
      setOtpBoxes(newBoxes);
      return;
    }

    newBoxes[index] = cleaned[cleaned.length - 1];
    setOtpBoxes(newBoxes);

    if (index < 5 && cleaned) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpBoxes[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newBoxes = [...otpBoxes];
    for (let i = 0; i < 6; i++) {
      newBoxes[i] = pasted[i] || '';
    }
    setOtpBoxes(newBoxes);

    const nextIndex = Math.min(pasted.length, 5);
    otpInputRefs.current[nextIndex]?.focus();
  };

  const getFullOtpString = () => otpBoxes.join('').trim();

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res && res.requiresOtp) {
        setSuccessMsg(res.message || 'Please verify your email address to complete sign in.');
        startCooldown(45);
        switchTo('otp');
        return;
      }
      if (onSuccess) onSuccess(res?.user);
      handleClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      const res = await register({
        name,
        email,
        phone,
        password,
        confirmPassword,
        role,
        preferences: { role }
      });

      if (res && res.requiresOtp) {
        setSuccessMsg(res.message || `A 6-digit verification code was sent to ${email}`);
        startCooldown(45);
        switchTo('otp');
      } else {
        if (onSuccess) onSuccess(res?.user);
        handleClose();
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    setError('');
    const otp = getFullOtpString();

    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);

    try {
      const res = await verifyOtp({
        email,
        phone,
        otp,
        type: 'registration'
      });
      if (onSuccess) onSuccess(res?.user);
      handleClose();
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setError('');
    setLoading(true);

    try {
      const res = await resendOtp({
        email,
        phone,
        type: mode === 'reset' ? 'password_reset' : 'registration'
      });
      setSuccessMsg(res?.message || 'A new verification code has been sent to your email.');
      startCooldown(45);
    } catch (err) {
      setError(err.message || 'Failed to resend code. Please wait a moment.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (!email) {
      setError('Please provide your registered email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await forgotPassword(email);
      setSuccessMsg(res?.message || `Password reset code sent to ${email}`);
      startCooldown(45);
      switchTo('reset');
    } catch (err) {
      setError(err.message || 'Could not find an account with that email.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    const otp = getFullOtpString();

    if (otp.length !== 6) {
      setError('Please enter the 6-digit code received via email.');
      return;
    }

    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await resetPassword({
        email,
        otp,
        newPassword: password,
        confirmPassword
      });
      setSuccessMsg('Password updated! You can now sign in with your new password.');
      setTimeout(() => {
        setPassword('');
        setConfirmPassword('');
        setOtpBoxes(['', '', '', '', '', '']);
        switchTo('signin');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please check your code.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await loginWithGoogle(role);
      if (onSuccess) onSuccess(res?.user);
      handleClose();
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const GoogleButton = () => (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold rounded-2xl text-xs flex items-center justify-center gap-2.5 shadow-xs transition disabled:opacity-50 cursor-pointer"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
        <path
          fill="rgb(66, 133, 244)"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
        />
        <path
          fill="rgb(52, 168, 83)"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
        />
        <path
          fill="rgb(251, 188, 5)"
          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
        />
        <path
          fill="rgb(234, 67, 53)"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
        />
      </svg>
      <span>Continue with Google</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 md:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col md:flex-row text-slate-800 transition-all max-h-[92vh]">
        
        {/* Left Branding Panel */}
        <div className="hidden md:flex flex-col justify-between w-[40%] bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-8 lg:p-10 text-white relative overflow-hidden select-none shrink-0 border-r border-emerald-900/40">
          <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center p-2 shadow-inner">
                <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
                  <circle cx="28" cy="24" r="10" fill="white" />
                  <rect x="20" y="42" width="16" height="42" rx="4" fill="white" />
                  <circle cx="70" cy="50" r="34" fill="white" />
                  <path d="M54 74V26L74 58V26H86V74L66 42V74H54Z" fill="rgb(6, 78, 59)" />
                </svg>
              </div>
              <div className="flex items-center font-black tracking-tight text-white text-lg uppercase leading-none">
                <span>INGREDO</span>
                <span className="ml-1.5 text-emerald-300 text-[10px] font-extrabold px-1.5 py-0.5 bg-white/10 rounded border border-white/20">
                  AI
                </span>
              </div>
            </div>

            <div className="mt-8 space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                <Sparkles className="w-3 h-3 text-emerald-300" />
                Next-Gen Kitchen OS
              </span>
              <h2 className="text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight">
                Cook Smarter with Multimodal AI
              </h2>
              <p className="text-xs text-emerald-100/70 font-medium leading-relaxed">
                Connect your pantry, craft bespoke recipes, and collaborate with verified culinary chefs in real time.
              </p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-4">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 mt-0.5">
                <Camera className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Visual Fridge Scanning</p>
                <p className="text-[11px] text-emerald-100/60 leading-tight mt-0.5">
                  Instant ingredient recognition via Gemini multimodal vision
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0 mt-0.5">
                <Refrigerator className="w-4 h-4 text-teal-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Smart Pantry & Zero Waste</p>
                <p className="text-[11px] text-emerald-100/60 leading-tight mt-0.5">
                  Expiry notifications and automated grocery replenishment
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0 mt-0.5">
                <Mic className="w-4 h-4 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Bilingual Voice Assistant</p>
                <p className="text-[11px] text-emerald-100/60 leading-tight mt-0.5">
                  Hands-free cooking mode in English and Roman Urdu
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-emerald-200/70 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Enterprise-Grade Security & Encrypted Auth</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="w-full md:w-[60%] bg-white p-6 sm:p-8 md:p-10 flex flex-col justify-between relative overflow-y-auto">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-95 transition flex items-center justify-center"
            title="Close dialog"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div>
            <div className="md:hidden flex items-center gap-2 mb-4">
              <IngredoLogo size={26} />
              <div className="flex items-center font-black tracking-tight text-slate-900 text-lg uppercase leading-none">
                <span>INGREDO</span>
                <span className="ml-1.5 text-emerald-600 text-[10px] font-extrabold px-1.5 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                  AI
                </span>
              </div>
            </div>

            {mode !== 'signin' && mode !== 'register' && (
              <button
                type="button"
                onClick={() => switchTo('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Sign In</span>
              </button>
            )}

            {(mode === 'signin' || mode === 'register') && (
              <div className="flex bg-slate-100 p-1 rounded-2xl mb-5 border border-slate-200/70 select-none">
                <button
                  type="button"
                  onClick={() => switchTo('signin')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition duration-200 ${
                    mode === 'signin'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchTo('register')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition duration-200 ${
                    mode === 'register'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <div className="mb-4">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {mode === 'otp'
                  ? 'Verify your email'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : mode === 'reset'
                  ? 'Set new password'
                  : mode === 'register'
                  ? 'Create your account'
                  : 'Welcome back'}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {mode === 'otp'
                  ? 'Enter the 6-digit verification code sent to your email inbox'
                  : mode === 'forgot'
                  ? 'We will send a 6-digit verification code to recover your account'
                  : mode === 'reset'
                  ? 'Enter your reset code and choose a new secure password'
                  : mode === 'register'
                  ? 'Start cooking smarter with AI-powered kitchen intelligence'
                  : 'Sign in to access your culinary dashboard and recipes'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-semibold flex items-start gap-2">
                <span className="text-sm">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="chef@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchTo('forgot')}
                      className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
                    >
                      Forgot?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-1 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Sign In'
                  )}
                </button>

                <div className="relative my-3 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative bg-white px-3">
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">
                      OR
                    </span>
                  </div>
                </div>

                <GoogleButton />
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    I am joining as:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('home_cook')}
                      className={`p-2.5 rounded-2xl border text-left transition duration-150 flex flex-col gap-1 cursor-pointer ${
                        role === 'home_cook'
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-600 shadow-xs'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Utensils
                          className={`w-3.5 h-3.5 ${
                            role === 'home_cook' ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-bold">Home Cook</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Recipes & pantry helper
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('chef')}
                      className={`p-2.5 rounded-2xl border text-left transition duration-150 flex flex-col gap-1 cursor-pointer ${
                        role === 'chef'
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-600 shadow-xs'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <ChefHat
                          className={`w-3.5 h-3.5 ${
                            role === 'chef' ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-bold">Professional Chef</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Publish culinary gigs
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahool Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Password (min 6)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Create Account & Get Code'
                  )}
                </button>

                <div className="relative my-2 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative bg-white px-3">
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">
                      OR QUICK CONTINUE WITH GOOGLE
                    </span>
                  </div>
                </div>

                <GoogleButton />
              </form>
            )}

            {mode === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-xs text-slate-600">
                    Verification code sent to:
                  </p>
                  <p className="text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-xl inline-block">
                    {email || phone}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2" onPaste={handleOtpPaste}>
                  {otpBoxes.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-10 h-12 text-center text-lg font-black bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 focus:bg-white rounded-2xl outline-none transition shadow-xs"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading || getFullOtpString().length !== 6}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Verify & Activate Account'
                  )}
                </button>

                <div className="text-center pt-1">
                  {countdown > 0 ? (
                    <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Resend code in <span className="font-bold text-slate-700">{countdown}s</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Didn't receive code? Resend
                    </button>
                  )}
                </div>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Registered Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Send Reset Code'
                  )}
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="text-center space-y-1">
                  <p className="text-xs text-slate-600">Enter reset code sent to:</p>
                  <p className="text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-xl inline-block">
                    {email}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2" onPaste={handleOtpPaste}>
                  {otpBoxes.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-10 h-12 text-center text-lg font-black bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 focus:bg-white rounded-2xl outline-none transition"
                    />
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    New Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || getFullOtpString().length !== 6}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    'Save New Password'
                  )}
                </button>

                <div className="text-center">
                  {countdown > 0 ? (
                    <p className="text-xs text-slate-500 font-medium">
                      Resend code in <span className="font-bold text-slate-700">{countdown}s</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
                    >
                      Resend reset code
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}