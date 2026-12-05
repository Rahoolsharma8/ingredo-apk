import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { IngredoLogo } from './IngredoLogo';
import {
  X,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  KeyRound
} from 'lucide-react';

const PLANS = [
  {
    id: 'monthly',
    name: '1 Month Starter',
    duration: '30 Days Full Access',
    price: 500,
    perMonth: 'Rs. 500 / mo',
    badge: null,
    features: [
      'Unlimited AI Chat & Vision Scanner',
      'Full ChefBazaar Marketplace Access',
      'Smart Pantry & Expiry Alerts',
      '7-Day Weekly Meal Planner & Grocery List'
    ]
  },
  {
    id: 'half_yearly',
    name: '6 Months Pro',
    duration: '180 Days Full Access',
    price: 2000,
    perMonth: 'Rs. 333 / mo',
    badge: 'MOST POPULAR • SAVE RS. 1,000',
    features: [
      'Everything in Monthly Plan',
      'Save Rs. 1,000 compared to monthly billing',
      'Priority Chef Bookings & Direct Chat',
      'Unlimited AI Recipe Formulations'
    ]
  },
  {
    id: 'annual',
    name: '1 Year Master',
    duration: '365 Days Full Access',
    price: 3500,
    perMonth: 'Rs. 292 / mo',
    badge: 'BEST VALUE • SAVE RS. 2,500',
    features: [
      'Full 12 Months Uninterrupted Access',
      'Save Rs. 2,500 (5 Months Completely Free)',
      'Verified Pro Member Badge',
      'All Future Culinary Tools Included'
    ]
  }
];

function checkLuhn(digits) {
  if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export default function SubscriptionModal({ isOpen, onClose, lockedFeatureName = '', onSuccess }) {
  const { user } = useAuth();

  const [selectedPlanId, setSelectedPlanId] = useState('half_yearly');
  const [cardHolder, setCardHolder] = useState(user?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const [step, setStep] = useState('card'); // 'card' | 'otp' | 'receipt'
  const [bankOtp, setBankOtp] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  if (!isOpen) return null;

  const selectedPlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[0];
  const formattedPrice = selectedPlan.price.toLocaleString();

  const handleCardNumberChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);
  };

  const handleExpiryChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setExpiry(digits);
    }
  };

  const rawDigits = cardNumber.replace(/\D/g, '');
  const cardNetwork = rawDigits.startsWith('4')
    ? 'VISA'
    : /^5[1-5]/.test(rawDigits) || /^2[2-7]/.test(rawDigits)
    ? 'MASTERCARD'
    : 'CARD';

  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    setError('');

    if (!checkLuhn(rawDigits)) {
      setError('Invalid card number. Please enter a valid Visa or Mastercard number.');
      return;
    }

    setProcessing(true);
    try {
      const res = await api.auth.initiateSubscription({
        planId: selectedPlan.id,
        cardNumber: rawDigits,
        cardHolder,
        expiry,
        cvc
      });
      setOtpInfo(res);
      setBankOtp('');
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Card declined by bank verification.');
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmOtp = async (e) => {
    e.preventDefault();
    setError('');
    setProcessing(true);

    try {
      const res = await api.auth.confirmSubscription({
        planId: selectedPlan.id,
        cardNumber: rawDigits,
        cardHolder,
        otp: bankOtp
      });

      setReceipt(res.subscription);
      setStep('receipt');
      if (onSuccess) onSuccess(res);
    } catch (err) {
      setError(err.message || 'Incorrect Bank OTP. Payment declined.');
    } finally {
      setProcessing(false);
    }
  };

  const handleClose = () => {
    setStep('card');
    setReceipt(null);
    setBankOtp('');
    setOtpInfo(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Modal Header */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <IngredoLogo size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  {step === 'receipt'
                    ? 'Membership Activated'
                    : step === 'otp'
                    ? 'Bank 3D-Secure Verification'
                    : 'Ingredo AI Pro'}
                </h2>
                {step === 'card' && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    PKR Plans
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {step === 'receipt'
                  ? 'All tools & ChefBazaar are now unlocked.'
                  : step === 'otp'
                  ? 'Enter the 6-digit verification code sent by your bank.'
                  : lockedFeatureName
                  ? `Subscribe to unlock ${lockedFeatureName}`
                  : 'Full access to all kitchen tools & ChefBazaar'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 3: RECEIPT SCREEN */}
        {step === 'receipt' && receipt && (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">
                Payment Verified — Rs. {Number(receipt.price).toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {receipt.planName} is now active on your account.
              </p>
            </div>

            <div className="max-w-md mx-auto bg-slate-50 rounded-2xl border border-slate-200 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID:</span>
                <span className="font-mono font-bold text-slate-900">{receipt.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method:</span>
                <span className="font-bold text-slate-900">
                  {receipt.cardBrand} •••• {receipt.cardLast4}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Valid Until:</span>
                <span className="font-bold text-emerald-700">
                  {new Date(receipt.expiresAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                handleClose();
                window.location.reload();
              }}
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md cursor-pointer"
            >
              Continue to Unlocked App
            </button>
          </div>
        )}

        {/* STEP 2: BANK 3D-SECURE OTP VERIFICATION SCREEN */}
        {step === 'otp' && (
          <div className="p-7 sm:p-10 max-w-md mx-auto space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <KeyRound className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">Verify Card Payment</h3>
              <p className="text-xs text-slate-500 mt-1">
                Authorizing <strong className="text-slate-800">Rs. {formattedPrice}</strong> on{' '}
                <strong className="text-slate-800">{cardNetwork} •••• {otpInfo?.cardLast4}</strong>.
                <br />
                Code sent to <strong className="text-slate-800">{otpInfo?.maskedEmail}</strong>
              </p>
            </div>

            {otpInfo?.devCode && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                Test Mode Bank OTP: <span className="font-mono text-sm tracking-widest">{otpInfo.devCode}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}

            <form onSubmit={handleConfirmOtp} className="space-y-4">
              <input
                type="text"
                required
                maxLength={6}
                inputMode="numeric"
                placeholder="Enter 6-Digit Bank OTP"
                value={bankOtp}
                onChange={(e) => setBankOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-4 py-3.5 text-center font-mono text-lg tracking-[0.4em] font-black bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={processing || bankOtp.length !== 6}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-sm rounded-xl shadow-lg cursor-pointer"
              >
                {processing ? 'Verifying with Bank...' : `Confirm & Pay Rs. ${formattedPrice}`}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('card');
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Change Card Details</span>
              </button>
            </form>
          </div>
        )}

        {/* STEP 1: PLAN SELECTION & CARD FORM */}
        {step === 'card' && (
          <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: 3 SUBSCRIPTION PLANS */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  1. Choose Your Plan
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  AI Chat Always Free
                </span>
              </div>

              <div className="space-y-3">
                {PLANS.map((plan) => {
                  const isSelected = plan.id === selectedPlanId;
                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`p-4 rounded-2xl border-2 transition cursor-pointer relative ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      {plan.badge && (
                        <span className="inline-block mb-1.5 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black tracking-wide">
                          {plan.badge}
                        </span>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-black text-slate-900">{plan.name}</h4>
                          <p className="text-[11px] text-slate-500">{plan.duration}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xl sm:text-2xl font-black text-slate-900">
                            Rs. {plan.price.toLocaleString()}
                          </span>
                          <span className="block text-[10px] font-bold text-slate-400">{plan.perMonth}</span>
                        </div>
                      </div>

                      <ul className="mt-2.5 pt-2.5 border-t border-slate-200/70 space-y-1">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE CARD PREVIEW & CARD PAYMENT FORM */}
            <div className="lg:col-span-6 space-y-4">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                2. Debit / Credit Card Details
              </span>

              {/* Visual Credit Card Preview */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 p-5 text-white shadow-lg space-y-5">
                <div className="flex items-center justify-between">
                  <CreditCard className="w-6 h-6 text-emerald-400" />
                  <span className="text-xs font-black tracking-widest text-emerald-300">{cardNetwork}</span>
                </div>
                <div className="font-mono text-base sm:text-lg tracking-widest">
                  {cardNumber || '•••• •••• •••• ••••'}
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <div>
                    <span className="block text-[9px] uppercase text-slate-400">Card Holder</span>
                    <span className="font-bold uppercase tracking-wide">{cardHolder || 'YOUR NAME'}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] uppercase text-slate-400">Expires</span>
                    <span className="font-mono font-bold">{expiry || 'MM/YY'}</span>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {error}
                </div>
              )}

              <form onSubmit={handleInitiatePayment} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahool Sharma"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Card Number</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      placeholder="4242 4242 4242 4242"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">
                      {cardNetwork}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      required
                      placeholder="MM/YY"
                      value={expiry}
                      onChange={handleExpiryChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">CVC / CVV</label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      inputMode="numeric"
                      placeholder="123"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition cursor-pointer mt-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {processing
                      ? 'Verifying Card...'
                      : `Verify Card & Pay Rs. ${formattedPrice}`}
                  </span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Luhn Checksum + 3D-Secure Bank OTP Protected</span>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}