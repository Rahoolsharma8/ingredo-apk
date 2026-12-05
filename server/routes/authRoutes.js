import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import {
  readDb,
  writeDb,
  saveOtpRecord,
  getLatestOtp,
  markOtpConsumed
} from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { sendOtpNotification } from '../services/notificationService.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'ingredo_culinary_secret_key_fyp_2026';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const PLAN_CONFIG = {
  monthly: { id: 'monthly', name: '1 Month Starter', price: 500, currency: 'PKR', durationDays: 30 },
  half_yearly: { id: 'half_yearly', name: '6 Months Pro', price: 2000, currency: 'PKR', durationDays: 180 },
  annual: { id: 'annual', name: '1 Year Master', price: 3500, currency: 'PKR', durationDays: 365 }
};

// Lifetime Free VIP Emails List
const LIFETIME_FREE_EMAILS = ['marklessy266@gmail.com'];

function computeUserAccess(user) {
  const email = String(user?.email || '').trim().toLowerCase();

  // Permanent Lifetime Free VIP Bypass for marklessy266@gmail.com
  if (LIFETIME_FREE_EMAILS.includes(email) || user?.isLifetimeFree === true) {
    const lifetimeExpiry = '2099-12-31T23:59:59.000Z';
    return {
      hasFullAccess: true,
      hasPaidActive: true,
      hasFreeTrialActive: false,
      trialEndsAt: lifetimeExpiry,
      daysRemaining: 99999,
      subscription: user.subscription || {
        planId: 'lifetime_vip',
        planName: 'Lifetime Free VIP',
        price: 0,
        currency: 'PKR',
        status: 'active',
        expiresAt: lifetimeExpiry
      }
    };
  }

  const now = Date.now();
  const createdMs = user.createdAt ? new Date(user.createdAt).getTime() : now;
  const trialEndsMs = user.trialEndsAt
    ? new Date(user.trialEndsAt).getTime()
    : createdMs + THIRTY_DAYS_MS;

  const sub = user.subscription || null;
  const subExpiresMs = sub?.expiresAt ? new Date(sub.expiresAt).getTime() : 0;

  const hasPaidActive = Boolean(sub && sub.status === 'active' && subExpiresMs > now);
  const hasFreeTrialActive = trialEndsMs > now;
  const hasFullAccess = hasPaidActive || hasFreeTrialActive;

  const activeUntilMs = hasPaidActive ? subExpiresMs : (hasFreeTrialActive ? trialEndsMs : 0);
  const daysRemaining = activeUntilMs > now
    ? Math.max(1, Math.ceil((activeUntilMs - now) / (1000 * 60 * 60 * 24)))
    : 0;

  return {
    hasFullAccess,
    hasPaidActive,
    hasFreeTrialActive,
    trialEndsAt: new Date(trialEndsMs).toISOString(),
    daysRemaining,
    subscription: sub
  };
}

function formatUserResponse(user) {
  const userRole = user.role || user.preferences?.role || 'home_cook';
  const access = computeUserAccess(user);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    avatar: user.avatar || null,
    role: userRole,
    emailVerified: user.emailVerified !== false,
    preferences: user.preferences,
    createdAt: user.createdAt,
    trialEndsAt: access.trialEndsAt,
    subscription: access.subscription,
    access
  };
}

// Luhn Algorithm to validate real card number checksum
function isValidCardNumberLuhn(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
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

// Rate Limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts from this IP. Please try again after 15 minutes.' }
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please wait a few minutes before trying again.' }
});

function generate6DigitOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function initializeUserWorkspace(db, userId) {
  if (!db.pantries) db.pantries = {};
  if (!db.pantries[userId]) {
    db.pantries[userId] = [
      { id: 'p_' + Date.now() + '_1', name: 'Cooking Oil', category: 'Sauces & Oils', quantity: 1, unit: 'bottle', expiryDate: '2026-12-31', addedAt: new Date().toISOString() },
      { id: 'p_' + Date.now() + '_2', name: 'Salt', category: 'Spices & Herbs', quantity: 500, unit: 'g', expiryDate: '2027-01-01', addedAt: new Date().toISOString() },
      { id: 'p_' + Date.now() + '_3', name: 'Garlic', category: 'Spices & Herbs', quantity: 5, unit: 'cloves', expiryDate: '2026-12-20', addedAt: new Date().toISOString() }
    ];
  }

  if (!db.mealPlans) db.mealPlans = {};
  if (!db.mealPlans[userId]) {
    db.mealPlans[userId] = {
      Monday: { breakfast: '', lunch: '', dinner: '' },
      Tuesday: { breakfast: '', lunch: '', dinner: '' },
      Wednesday: { breakfast: '', lunch: '', dinner: '' },
      Thursday: { breakfast: '', lunch: '', dinner: '' },
      Friday: { breakfast: '', lunch: '', dinner: '' },
      Saturday: { breakfast: '', lunch: '', dinner: '' },
      Sunday: { breakfast: '', lunch: '', dinner: '' }
    };
  }

  if (!db.groceries) db.groceries = {};
  if (!db.groceries[userId]) db.groceries[userId] = [];

  if (!db.favorites) db.favorites = {};
  if (!db.favorites[userId]) db.favorites[userId] = [];
}

// POST /api/auth/register
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword, role, preferences } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const userRole = role === 'chef' || preferences?.role === 'chef' ? 'chef' : 'home_cook';

    const db = readDb();
    const existingIndex = db.users.findIndex(u => u.email.toLowerCase() === cleanEmail);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let targetUserId = null;
    const nowIso = new Date().toISOString();
    const trialEndsIso = new Date(Date.now() + THIRTY_DAYS_MS).toISOString();

    if (existingIndex !== -1) {
      const existingUser = db.users[existingIndex];
      if (existingUser.emailVerified) {
        return res.status(409).json({ error: 'An active account with this email already exists. Please sign in.' });
      }

      db.users[existingIndex].name = name.trim();
      db.users[existingIndex].password = hashedPassword;
      db.users[existingIndex].role = userRole;
      db.users[existingIndex].phone = phone ? phone.trim() : existingUser.phone;
      db.users[existingIndex].trialEndsAt = existingUser.trialEndsAt || trialEndsIso;
      db.users[existingIndex].preferences = { ...(existingUser.preferences || {}), ...(preferences || {}), role: userRole };
      db.users[existingIndex].updatedAt = nowIso;
      targetUserId = db.users[existingIndex].id;
      writeDb(db);
    } else {
      targetUserId = 'user_' + Date.now();
      const newUser = {
        id: targetUserId,
        name: name.trim(),
        email: cleanEmail,
        phone: phone ? phone.trim() : null,
        password: hashedPassword,
        role: userRole,
        emailVerified: false,
        phoneVerified: false,
        createdAt: nowIso,
        trialEndsAt: trialEndsIso,
        subscription: null,
        preferences: { dietary: [], skillLevel: 'Intermediate', allergies: [], ...(preferences || {}), role: userRole }
      };

      db.users.push(newUser);
      initializeUserWorkspace(db, newUser.id);
      writeDb(db);
    }

    const rawOtp = generate6DigitOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    saveOtpRecord({
      email: cleanEmail,
      phone: phone ? phone.trim() : null,
      otpHash,
      type: 'registration',
      expiresAt
    });

    await sendOtpNotification({
      email: cleanEmail,
      phone: phone ? phone.trim() : null,
      code: rawOtp,
      type: 'registration'
    });

    const hasSmtp = Boolean(process.env.SMTP_USER || process.env.GMAIL_USER);
    return res.status(201).json({
      message: hasSmtp
        ? `A 6-digit verification code has been sent to ${cleanEmail}.`
        : 'Registration initiated. (Test mode: verification code provided below).',
      requiresOtp: true,
      email: cleanEmail,
      phone: phone ? phone.trim() : null,
      userId: targetUserId,
      devCode: !hasSmtp ? rawOtp : undefined,
      hasSmtp
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Server error during registration.' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', otpLimiter, async (req, res) => {
  try {
    const { email, phone, otp, type = 'registration' } = req.body;

    if (!otp || (!email && !phone)) {
      return res.status(400).json({ error: 'Verification code and email or phone are required.' });
    }

    const cleanOtp = otp.toString().trim();
    if (cleanOtp.length !== 6) {
      return res.status(400).json({ error: 'Verification code must be exactly 6 digits.' });
    }

    const cleanEmail = email ? email.toLowerCase().trim() : null;
    const cleanPhone = phone ? phone.trim() : null;

    const otpRecord = getLatestOtp({ email: cleanEmail, phone: cleanPhone, type });
    if (!otpRecord) {
      return res.status(400).json({ error: 'Verification code has expired or is invalid. Please request a new code.' });
    }

    const isMatch = await bcrypt.compare(cleanOtp, otpRecord.otpHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect verification code. Please check and try again.' });
    }

    markOtpConsumed(otpRecord.id);

    const db = readDb();
    const userIndex = db.users.findIndex(u =>
      (cleanEmail && u.email.toLowerCase() === cleanEmail) ||
      (cleanPhone && u.phone === cleanPhone)
    );

    if (userIndex === -1) {
      return res.status(404).json({ error: 'User record not found.' });
    }

    db.users[userIndex].emailVerified = true;
    if (cleanPhone) db.users[userIndex].phoneVerified = true;
    db.users[userIndex].verifiedAt = new Date().toISOString();
    if (!db.users[userIndex].trialEndsAt) {
      db.users[userIndex].trialEndsAt = new Date(Date.now() + THIRTY_DAYS_MS).toISOString();
    }
    writeDb(db);

    const verifiedUser = db.users[userIndex];
    const formattedUser = formatUserResponse(verifiedUser);

    const token = jwt.sign(
      { id: verifiedUser.id, email: verifiedUser.email, name: verifiedUser.name, role: formattedUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Verification successful! Welcome to Ingredo AI — your first 30 days are FREE!',
      token,
      user: formattedUser
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: 'Server error during OTP verification.' });
  }
});

// POST /api/auth/resend-otp
router.post('/resend-otp', otpLimiter, async (req, res) => {
  try {
    const { email, phone, type = 'registration' } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ error: 'Email or phone number is required.' });
    }

    const cleanEmail = email ? email.toLowerCase().trim() : null;
    const cleanPhone = phone ? phone.trim() : null;

    const existingOtp = getLatestOtp({ email: cleanEmail, phone: cleanPhone, type });
    if (existingOtp && existingOtp.createdTimestamp) {
      const elapsed = Date.now() - existingOtp.createdTimestamp;
      const cooldownMs = 45 * 1000;
      if (elapsed < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - elapsed) / 1000);
        return res.status(429).json({
          error: `Please wait ${remainingSeconds} second${remainingSeconds > 1 ? 's' : ''} before requesting another code.`,
          retryAfter: remainingSeconds
        });
      }
    }

    const rawOtp = generate6DigitOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    saveOtpRecord({
      email: cleanEmail,
      phone: cleanPhone,
      otpHash,
      type,
      expiresAt
    });

    await sendOtpNotification({
      email: cleanEmail,
      phone: cleanPhone,
      code: rawOtp,
      type
    });

    const hasSmtp = Boolean(process.env.SMTP_USER || process.env.GMAIL_USER);
    return res.json({
      message: hasSmtp
        ? `A fresh 6-digit verification code has been sent to ${cleanEmail}.`
        : 'A fresh 6-digit verification code has been generated.',
      cooldown: 45,
      devCode: !hasSmtp ? rawOtp : undefined,
      hasSmtp
    });
  } catch (err) {
    console.error('Resend OTP error:', err);
    return res.status(500).json({ error: 'Server error while resending verification code.' });
  }
});

// POST /api/auth/google
router.post('/google', authLimiter, async (req, res) => {
  try {
    const { email, name, avatar, googleUid, role } = req.body;

    if (!email || !googleUid) {
      return res.status(400).json({ error: 'Google account email and UID are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    let userIndex = db.users.findIndex(u => u.email.toLowerCase() === cleanEmail);
    let userRecord;

    if (userIndex !== -1) {
      db.users[userIndex].emailVerified = true;
      db.users[userIndex].googleUid = googleUid;
      if (avatar && !db.users[userIndex].avatar) {
        db.users[userIndex].avatar = avatar;
      }
      if (!db.users[userIndex].role) {
        db.users[userIndex].role = db.users[userIndex].preferences?.role || role || 'home_cook';
      }
      if (!db.users[userIndex].trialEndsAt) {
        const baseTime = db.users[userIndex].createdAt ? new Date(db.users[userIndex].createdAt).getTime() : Date.now();
        db.users[userIndex].trialEndsAt = new Date(baseTime + THIRTY_DAYS_MS).toISOString();
      }
      db.users[userIndex].updatedAt = new Date().toISOString();
      writeDb(db);
      userRecord = db.users[userIndex];
    } else {
      const userRole = role === 'chef' ? 'chef' : 'home_cook';
      const newUserId = 'user_' + Date.now();
      const nowIso = new Date().toISOString();
      userRecord = {
        id: newUserId,
        name: (name || cleanEmail.split('@')[0]).trim(),
        email: cleanEmail,
        phone: null,
        password: null,
        avatar: avatar || null,
        googleUid,
        role: userRole,
        emailVerified: true,
        phoneVerified: false,
        createdAt: nowIso,
        trialEndsAt: new Date(Date.now() + THIRTY_DAYS_MS).toISOString(),
        subscription: null,
        preferences: { dietary: [], skillLevel: 'Intermediate', allergies: [], role: userRole }
      };

      db.users.push(userRecord);
      initializeUserWorkspace(db, newUserId);
      writeDb(db);
    }

    const formattedUser = formatUserResponse(userRecord);
    const token = jwt.sign(
      { id: userRecord.id, email: userRecord.email, name: userRecord.name, role: formattedUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Signed in with Google!',
      token,
      user: formattedUser
    });
  } catch (err) {
    console.error('Google auth error:', err);
    return res.status(500).json({ error: 'Server error during Google authentication.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email address is required.' });

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    const user = db.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) return res.status(404).json({ error: 'No account registered with this email address.' });

    const rawOtp = generate6DigitOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);
    saveOtpRecord({ email: cleanEmail, otpHash, type: 'password_reset', expiresAt: Date.now() + 10 * 60 * 1000 });
    await sendOtpNotification({ email: cleanEmail, code: rawOtp, type: 'password_reset' });

    const hasSmtp = Boolean(process.env.SMTP_USER || process.env.GMAIL_USER);
    return res.json({
      message: hasSmtp ? `A 6-digit password reset code has been sent to ${cleanEmail}.` : 'A 6-digit password reset code has been generated.',
      email: cleanEmail,
      devCode: !hasSmtp ? rawOtp : undefined,
      hasSmtp
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error during password reset request.' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ error: 'Email, verification code, and new password are required.' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    if (confirmPassword !== undefined && newPassword !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match.' });

    const cleanEmail = email.toLowerCase().trim();
    const otpRecord = getLatestOtp({ email: cleanEmail, type: 'password_reset' });
    if (!otpRecord) return res.status(400).json({ error: 'Reset code is expired or invalid.' });

    const isMatch = await bcrypt.compare(otp.toString().trim(), otpRecord.otpHash);
    if (!isMatch) return res.status(400).json({ error: 'Incorrect verification code.' });

    markOtpConsumed(otpRecord.id);

    const db = readDb();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === cleanEmail);
    if (userIndex === -1) return res.status(404).json({ error: 'User record not found.' });

    const salt = await bcrypt.genSalt(10);
    db.users[userIndex].password = await bcrypt.hash(newPassword, salt);
    db.users[userIndex].updatedAt = new Date().toISOString();
    writeDb(db);

    return res.json({ message: 'Password reset successfully!' });
  } catch (err) {
    return res.status(500).json({ error: 'Server error during password reset.' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === cleanEmail);

    if (userIndex === -1) return res.status(401).json({ error: 'Invalid email or password.' });
    const user = db.users[userIndex];

    if (!user.password) {
      return res.status(400).json({ error: 'This account uses Google Sign-In. Please click "Continue with Google".' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password.' });

    if (user.emailVerified === false && user.email !== 'chef@ingredo.ai') {
      const rawOtp = generate6DigitOtp();
      const otpHash = await bcrypt.hash(rawOtp, 10);
      saveOtpRecord({ email: cleanEmail, phone: user.phone, otpHash, type: 'registration', expiresAt: Date.now() + 10 * 60 * 1000 });
      await sendOtpNotification({ email: cleanEmail, phone: user.phone, code: rawOtp, type: 'registration' });

      const hasSmtp = Boolean(process.env.SMTP_USER || process.env.GMAIL_USER);
      return res.status(403).json({
        error: 'Your email address is not yet verified.',
        requiresOtp: true,
        email: cleanEmail,
        phone: user.phone,
        devCode: !hasSmtp ? rawOtp : undefined,
        hasSmtp
      });
    }

    if (!db.users[userIndex].trialEndsAt) {
      const baseTime = user.createdAt ? new Date(user.createdAt).getTime() : Date.now();
      db.users[userIndex].trialEndsAt = new Date(baseTime + THIRTY_DAYS_MS).toISOString();
      writeDb(db);
    }

    const formattedUser = formatUserResponse(db.users[userIndex]);
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: formattedUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: formattedUser
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error during login.' });
  }
});

// STEP 1: Validate Card (Luhn + Expiry + CVC) & Send 6-Digit Bank OTP
router.post('/subscribe/initiate', authenticateToken, otpLimiter, async (req, res) => {
  try {
    const { planId, cardNumber, cardHolder, expiry, cvc } = req.body;

    const selectedPlan = PLAN_CONFIG[planId];
    if (!selectedPlan) {
      return res.status(400).json({ error: 'Please select a valid subscription plan.' });
    }

    const digitsOnly = String(cardNumber || '').replace(/\D/g, '');
    if (!isValidCardNumberLuhn(digitsOnly)) {
      return res.status(400).json({
        error: 'Invalid card number. Card failed bank checksum verification.'
      });
    }

    if (!cardHolder || cardHolder.trim().length < 2) {
      return res.status(400).json({ error: 'Cardholder name is required.' });
    }

    if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry.trim())) {
      return res.status(400).json({ error: 'Please enter a valid expiry date (MM/YY).' });
    }

    const [expMonthStr, expYearStr] = expiry.trim().split('/');
    const expMonth = Number(expMonthStr);
    const expYear = 2000 + Number(expYearStr);
    const now = new Date();
    if (
      expMonth < 1 ||
      expMonth > 12 ||
      expYear < now.getFullYear() ||
      (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
    ) {
      return res.status(400).json({ error: 'Card is expired. Please use a valid card.' });
    }

    const cvcDigits = String(cvc || '').replace(/\D/g, '');
    if (cvcDigits.length < 3 || cvcDigits.length > 4) {
      return res.status(400).json({ error: 'Invalid CVC/CVV security code.' });
    }

    const db = readDb();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const rawOtp = generate6DigitOtp();
    const otpHash = await bcrypt.hash(rawOtp, 10);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    saveOtpRecord({
      email: user.email.toLowerCase(),
      phone: user.phone || null,
      otpHash,
      type: 'payment_3ds',
      expiresAt
    });

    await sendOtpNotification({
      email: user.email.toLowerCase(),
      phone: user.phone || null,
      code: rawOtp,
      type: 'payment_3ds'
    });

    const hasSmtp = Boolean(process.env.SMTP_USER || process.env.GMAIL_USER);
    return res.json({
      requiresBankOtp: true,
      message: hasSmtp
        ? `Bank 3D-Secure OTP sent to ${user.email}.`
        : 'Bank 3D-Secure verification code generated.',
      maskedEmail: user.email,
      cardLast4: digitsOnly.slice(-4),
      devCode: !hasSmtp ? rawOtp : undefined
    });
  } catch (err) {
    console.error('Initiate payment error:', err);
    return res.status(500).json({ error: 'Bank verification failed. Please try again.' });
  }
});

// STEP 2: Verify 6-Digit Bank OTP & Activate Subscription
router.post('/subscribe/confirm', authenticateToken, otpLimiter, async (req, res) => {
  try {
    const { planId, cardNumber, cardHolder, otp } = req.body;

    const selectedPlan = PLAN_CONFIG[planId];
    if (!selectedPlan) {
      return res.status(400).json({ error: 'Invalid subscription plan.' });
    }

    const cleanOtp = String(otp || '').trim();
    if (cleanOtp.length !== 6) {
      return res.status(400).json({ error: 'Please enter the 6-digit Bank OTP code.' });
    }

    const db = readDb();
    const userIndex = db.users.findIndex((u) => u.id === req.user.id);
    if (userIndex === -1) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const user = db.users[userIndex];
    const otpRecord = getLatestOtp({
      email: user.email.toLowerCase(),
      type: 'payment_3ds'
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Bank OTP expired or invalid. Please retry payment.' });
    }

    const isMatch = await bcrypt.compare(cleanOtp, otpRecord.otpHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect Bank OTP. Payment declined.' });
    }

    markOtpConsumed(otpRecord.id);

    const digitsOnly = String(cardNumber || '').replace(/\D/g, '');
    let cardBrand = 'Card';
    if (digitsOnly.startsWith('4')) cardBrand = 'Visa';
    else if (/^5[1-5]/.test(digitsOnly) || /^2[2-7]/.test(digitsOnly)) cardBrand = 'Mastercard';
    else if (/^3[47]/.test(digitsOnly)) cardBrand = 'American Express';

    const existingSub = user.subscription;
    const baseTimestamp =
      existingSub && existingSub.expiresAt && new Date(existingSub.expiresAt).getTime() > Date.now()
        ? new Date(existingSub.expiresAt).getTime()
        : Date.now();

    const expiresAt = new Date(
      baseTimestamp + selectedPlan.durationDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const transactionId = 'TXN-' + Math.floor(10000000 + Math.random() * 90000000);

    db.users[userIndex].subscription = {
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      price: selectedPlan.price,
      currency: selectedPlan.currency,
      durationDays: selectedPlan.durationDays,
      status: 'active',
      cardBrand,
      cardLast4: digitsOnly.slice(-4),
      cardHolder: (cardHolder || user.name).trim(),
      transactionId,
      purchasedAt: new Date().toISOString(),
      expiresAt
    };

    writeDb(db);

    const formattedUser = formatUserResponse(db.users[userIndex]);
    return res.json({
      message: `${selectedPlan.name} activated!`,
      subscription: db.users[userIndex].subscription,
      user: formattedUser
    });
  } catch (err) {
    console.error('Confirm payment error:', err);
    return res.status(500).json({ error: 'Payment confirmation failed.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  return res.json({
    user: formatUserResponse(user)
  });
});

export default router;