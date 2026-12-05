import express from 'express';
import nodemailer from 'nodemailer';
import { readDb, writeDb } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all gigs
router.get('/gigs', (req, res) => {
  const db = readDb();
  let gigs = db.gigs || [];
  const { category, search, cuisine } = req.query;

  if (search) {
    const q = search.toLowerCase();
    gigs = gigs.filter(g =>
      (g.title || '').toLowerCase().includes(q) ||
      (g.chefName || '').toLowerCase().includes(q) ||
      (g.description || '').toLowerCase().includes(q)
    );
  }

  if (category && category !== 'All') {
    const catLower = category.toLowerCase().trim();
    gigs = gigs.filter(g =>
      (g.category || '').toLowerCase().trim() === catLower ||
      (g.category || '').toLowerCase().includes(catLower)
    );
  }

  if (cuisine && cuisine !== 'All') {
    gigs = gigs.filter(g => (g.cuisine || '').toLowerCase().includes(cuisine.toLowerCase()));
  }

  return res.json({ gigs });
});

// Get single gig
router.get('/gigs/:id', (req, res) => {
  const db = readDb();
  const gig = (db.gigs || []).find(g => g.id === req.params.id);
  if (!gig) return res.status(404).json({ error: 'Gig not found.' });
  return res.json({ gig });
});

// Create new gig (Chef Seller Mode)
router.post('/gigs', authenticateToken, (req, res) => {
  try {
    const {
      title,
      category,
      cuisine,
      pricePerPortion,
      minPortions = 2,
      deliveryTime = '2-4 hours notice',
      description,
      ingredientsIncluded = [],
      chefBio = '',
      image
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Gig title is required.' });
    }
    if (!pricePerPortion || Number(pricePerPortion) <= 0) {
      return res.status(400).json({ error: 'Valid price per portion is required.' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Dish description is required.' });
    }

    const db = readDb();
    if (!db.gigs) db.gigs = [];

    const newGig = {
      id: 'gig_' + Date.now(),
      chefId: req.user.id,
      chefName: req.user.name || 'Master Chef',
      chefAvatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80',
      chefBadge: 'Verified Pro Chef',
      title: String(title).trim(),
      category: category || 'Desi Catering',
      cuisine: cuisine || 'Pakistani / South Asian',
      pricePerPortion: Number(pricePerPortion),
      minPortions: Number(minPortions) || 2,
      deliveryTime: deliveryTime || '2-4 hours notice',
      rating: 5.0,
      reviewsCount: 1,
      image: image || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
      description: String(description).trim(),
      ingredientsIncluded: Array.isArray(ingredientsIncluded) ? ingredientsIncluded : [ingredientsIncluded],
      chefBio: chefBio || `Specialist home chef catering restaurant-quality ${cuisine || 'gourmet'} dishes.`,
      createdAt: new Date().toISOString()
    };

    db.gigs.unshift(newGig);
    writeDb(db);

    return res.status(201).json({ message: 'Gig published successfully!', gig: newGig });
  } catch (err) {
    console.error('Create gig error:', err);
    return res.status(500).json({ error: 'Failed to create gig.' });
  }
});

// Update existing gig
router.put('/gigs/:id', authenticateToken, (req, res) => {
  try {
    const db = readDb();
    if (!db.gigs) db.gigs = [];
    const idx = db.gigs.findIndex(g => g.id === req.params.id && g.chefId === req.user.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Gig not found or unauthorized.' });
    }

    const updated = {
      ...db.gigs[idx],
      ...req.body,
      pricePerPortion: Number(req.body.pricePerPortion ?? db.gigs[idx].pricePerPortion),
      minPortions: Number(req.body.minPortions ?? db.gigs[idx].minPortions),
      updatedAt: new Date().toISOString()
    };

    db.gigs[idx] = updated;
    writeDb(db);
    return res.json({ message: 'Gig updated successfully!', gig: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update gig.' });
  }
});

// Delete gig
router.delete('/gigs/:id', authenticateToken, (req, res) => {
  const db = readDb();
  const gigId = req.params.id;
  const initialCount = (db.gigs || []).length;

  db.gigs = (db.gigs || []).filter(g => !(g.id === gigId && g.chefId === req.user.id));

  if (db.gigs.length === initialCount) {
    return res.status(404).json({ error: 'Gig not found or unauthorized.' });
  }

  writeDb(db);
  return res.json({ message: 'Gig deleted successfully.' });
});

// Place new Order
router.post('/orders', authenticateToken, (req, res) => {
  try {
    const {
      gigId,
      portions,
      packageType = 'Basic',
      eventDate,
      notes,
      deliveryAddress
    } = req.body;

    const db = readDb();
    const gig = (db.gigs || []).find(g => g.id === gigId);

    if (!gig) {
      return res.status(404).json({ error: 'Gig not found.' });
    }

    const portionsCount = Number(portions) || gig.minPortions || 2;
    const tierMultiplier = packageType === 'Premium' ? 2.2 : (packageType === 'Standard' ? 1.5 : 1.0);
    const unitPrice = Math.round(gig.pricePerPortion * tierMultiplier);
    const subtotal = portionsCount * unitPrice;
    const serviceFee = Math.max(50, Math.round(subtotal * 0.05));
    const totalPrice = subtotal + serviceFee;
    const orderNumber = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = {
      id: 'ord_' + Date.now(),
      orderNumber,
      gigId: gig.id,
      gigTitle: gig.title,
      gigImage: gig.image,
      buyerId: req.user.id,
      buyerName: req.user.name || 'Foodie Customer',
      buyerEmail: req.user.email,
      chefId: gig.chefId,
      chefName: gig.chefName,
      packageType,
      portions: portionsCount,
      pricePerPortion: unitPrice,
      subtotal,
      serviceFee,
      totalPrice,
      status: 'pending',
      eventDate: eventDate || new Date().toISOString().split('T')[0],
      notes: notes || 'Standard dietary preparation',
      deliveryAddress: deliveryAddress || 'Contact via In-Chat Messenger',
      createdAt: new Date().toISOString()
    };

    if (!db.orders) db.orders = [];
    db.orders.unshift(newOrder);

    const threadId = `${gig.id}_${req.user.id}`;
    if (!db.marketplaceMessages) db.marketplaceMessages = {};
    if (!db.marketplaceMessages[threadId]) db.marketplaceMessages[threadId] = [];

    db.marketplaceMessages[threadId].push({
      id: 'msg_' + Date.now(),
      senderId: req.user.id,
      senderName: req.user.name || 'Foodie Customer',
      receiverId: gig.chefId,
      receiverName: gig.chefName,
      gigId: gig.id,
      gigTitle: gig.title,
      text: `Hello Chef ${gig.chefName}! I just booked order ${orderNumber} (${packageType} Package) for ${portionsCount} portions of "${gig.title}". Event Date: ${newOrder.eventDate}. Total: Rs. ${totalPrice}. Notes: ${notes || 'Standard recipe'}.`,
      timestamp: new Date().toISOString()
    });

    writeDb(db);
    return res.status(201).json({ message: 'Order booked successfully!', order: newOrder, threadId });
  } catch (err) {
    console.error('Order booking error:', err);
    return res.status(500).json({ error: 'Failed to place order.' });
  }
});

// Get user orders
router.get('/orders', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const allOrders = db.orders || [];

  const asBuyer = allOrders.filter(o => o.buyerId === userId);
  const asChef = allOrders.filter(o => o.chefId === userId);

  return res.json({ asBuyer, asChef, totalOrders: asBuyer.length + asChef.length });
});

// Update order status
router.put('/orders/:id/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  const db = readDb();
  const order = (db.orders || []).find(o => o.id === req.params.id);

  if (!order) return res.status(404).json({ error: 'Order not found.' });

  let nextStatus = status;
  if (status === 'Chef Accepted & Prepping' || status === 'Cooking in Kitchen') nextStatus = 'in_progress';
  if (status === 'Completed & Delivered' || status === 'Out for Delivery') nextStatus = 'delivered';
  if (status === 'Order Placed (Pending)') nextStatus = 'pending';

  order.status = nextStatus;

  const threadId = `${order.gigId}_${order.buyerId}`;
  if (!db.marketplaceMessages) db.marketplaceMessages = {};
  if (!db.marketplaceMessages[threadId]) db.marketplaceMessages[threadId] = [];

  const statusLabel = nextStatus === 'in_progress' ? 'Accepted & In Prep 🔥' : (nextStatus === 'delivered' ? 'Delivered & Completed ✅' : nextStatus);
  db.marketplaceMessages[threadId].push({
    id: 'msg_' + Date.now(),
    senderId: req.user.id,
    senderName: req.user.name || order.chefName,
    receiverId: order.buyerId,
    receiverName: order.buyerName,
    gigId: order.gigId,
    gigTitle: order.gigTitle,
    text: `Order Status Update: Chef ${order.chefName} updated Order ${order.orderNumber || order.id} to "${statusLabel}"!`,
    timestamp: new Date().toISOString()
  });

  writeDb(db);
  return res.json({ message: 'Order status updated successfully.', order });
});

// =========================================================================
// DIRECT PAYOUT & ADMIN + CHEF EMAIL NOTIFICATION ROUTES
// =========================================================================

// GET /api/marketplace/payouts - Get Chef Payout History
router.get('/payouts', authenticateToken, (req, res) => {
  const db = readDb();
  const userPayouts = (db.payouts || []).filter(p => p.chefId === req.user.id);
  return res.json({ payouts: userPayouts });
});

// POST /api/marketplace/payout - Request Withdrawal & Send Admin + User Emails
router.post('/payout', authenticateToken, async (req, res) => {
  try {
    const { method, bankName, accountTitle, accountNumber, amount } = req.body;
    const reqAmount = Number(amount);

    if (!reqAmount || reqAmount < 100) {
      return res.status(400).json({ error: 'Minimum withdrawal amount is Rs. 100.' });
    }
    if (!accountTitle || !String(accountTitle).trim()) {
      return res.status(400).json({ error: 'Account holder title is required.' });
    }
    if (!accountNumber || String(accountNumber).trim().length < 7) {
      return res.status(400).json({ error: 'Valid account number, mobile wallet, or IBAN is required.' });
    }

    const db = readDb();
    if (!db.payouts) db.payouts = [];

    const userRecord = (db.users || []).find(u => u.id === req.user.id);
    const chefEmail = (req.user.email || userRecord?.email || '').trim();
    const chefName = (req.user.name || userRecord?.name || 'Chef').trim();

    const institution = method === 'Bank Transfer' ? (bankName || 'Bank Transfer') : (method || 'JazzCash');
    const payoutRecord = {
      id: 'PAY-' + Math.floor(100000 + Math.random() * 900000),
      chefId: req.user.id,
      chefName,
      chefEmail,
      method: method || 'JazzCash',
      institution,
      accountTitle: String(accountTitle).trim(),
      accountNumber: String(accountNumber).trim(),
      amount: reqAmount,
      status: 'Processing (24 Hours)',
      createdAt: new Date().toISOString()
    };

    db.payouts.unshift(payoutRecord);
    writeDb(db);

    const gmailUser = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '').replace(/\s+/g, '');
    const adminEmail = (process.env.ADMIN_PAYOUT_EMAIL || gmailUser).trim();

    if (gmailUser && gmailPass) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: gmailUser,
            pass: gmailPass
          }
        });

        const emailTasks = [];

        // 1. Admin Alert Email (to You)
        if (adminEmail) {
          emailTasks.push(
            transporter.sendMail({
              from: `"Ingredo AI Payouts" <${gmailUser}>`,
              to: adminEmail,
              subject: `New Payout Request: Rs. ${reqAmount} by ${chefName} (${payoutRecord.id})`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; background: #ffffff;">
                  <h2 style="color: #059669; margin: 0 0 8px;">New Chef Withdrawal Request</h2>
                  <p style="color: #334155; font-size: 14px; line-height: 1.5; margin: 0 0 18px;">
                    A chef has requested to withdraw their earnings from <strong>Ingredo AI (ChefBazaar)</strong>. Please transfer the amount within <strong>24 hours</strong>:
                  </p>
                  <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #f8fafc; border-radius: 10px;">
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Payout ID</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${payoutRecord.id}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Chef Name</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${chefName} (${chefEmail})</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Amount to Transfer</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #059669; font-size: 16px;">Rs. ${payoutRecord.amount}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Payment Method / Bank</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${payoutRecord.institution}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Account Holder Title</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${payoutRecord.accountTitle}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; color: #64748b;">Account Number / IBAN</td>
                      <td style="padding: 10px 14px; font-weight: bold; color: #0f172a; font-size: 14px;">${payoutRecord.accountNumber}</td>
                    </tr>
                  </table>
                </div>
              `
            })
          );
        }

        // 2. Chef Confirmation Email (Sent from "Ingredo AI")
        if (chefEmail) {
          emailTasks.push(
            transporter.sendMail({
              from: `"Ingredo AI" <${gmailUser}>`,
              to: chefEmail,
              subject: `Withdrawal Request Confirmed (${payoutRecord.id}) — Ingredo AI`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; background: #ffffff;">
                  <div style="margin-bottom: 18px;">
                    <span style="display: inline-block; background: #ecfdf5; color: #059669; font-weight: bold; font-size: 12px; padding: 5px 12px; border-radius: 999px; border: 1px solid #a7f3d0;">
                      Ingredo AI • ChefBazaar Payouts
                    </span>
                  </div>
                  <h2 style="color: #0f172a; margin: 0 0 10px; font-size: 20px;">
                    Assalam-o-Alaikum ${chefName},
                  </h2>
                  <p style="color: #334155; font-size: 14px; line-height: 1.6; margin: 0 0 18px;">
                    Aap ki withdrawal request receive ho gayi hai. <strong>Paisa 24 hours ke andar aap ke account mein transfer ho jayega.</strong>
                  </p>
                  <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #f8fafc; border-radius: 12px; overflow: hidden;">
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Reference ID</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${payoutRecord.id}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Withdrawal Amount</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #059669; font-size: 15px;">Rs. ${payoutRecord.amount}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #64748b;">Method / Bank</td>
                      <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #0f172a;">${payoutRecord.institution}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; color: #64748b;">Account / Number</td>
                      <td style="padding: 10px 14px; font-weight: bold; color: #0f172a;">${payoutRecord.accountNumber} (${payoutRecord.accountTitle})</td>
                    </tr>
                  </table>
                  <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 20px;">
                    Shukriya,<br/>
                    <strong style="color: #0f172a;">Team Ingredo AI</strong>
                  </p>
                </div>
              `
            })
          );
        }

        await Promise.all(emailTasks);
      } catch (mailErr) {
        console.error('Payout email error:', mailErr);
      }
    }

    return res.status(201).json({
      message: 'Withdrawal request submitted! Paisa 24 hours ke andar aap ke account mein transfer ho jayega.',
      payout: payoutRecord
    });
  } catch (err) {
    console.error('Payout request error:', err);
    return res.status(500).json({ error: 'Failed to submit withdrawal request.' });
  }
});

// Get all inbox conversations for current user
router.get('/chat/inbox/all', authenticateToken, (req, res) => {
  const db = readDb();
  const userId = req.user.id;
  const allThreads = db.marketplaceMessages || {};
  const conversations = [];

  for (const [threadId, msgs] of Object.entries(allThreads)) {
    if (!Array.isArray(msgs) || msgs.length === 0) continue;
    const isParticipant = msgs.some(m => m.senderId === userId || m.receiverId === userId) || threadId.includes(userId);
    if (!isParticipant) continue;

    const last = msgs[msgs.length - 1];
    const first = msgs[0];
    conversations.push({
      threadId,
      gigId: last.gigId || first.gigId || null,
      gigTitle: last.gigTitle || first.gigTitle || 'Culinary Inquiry',
      chefId: first.receiverId || null,
      chefName: first.receiverName || 'Chef',
      buyerId: first.senderId || null,
      buyerName: first.senderName || 'Home Cook',
      lastMessage: last.text,
      updatedAt: last.timestamp
    });
  }

  return res.json({ conversations });
});

// Send in-chat message
router.post('/chat', authenticateToken, (req, res) => {
  const {
    threadId,
    text,
    receiverId,
    receiverName,
    gigId,
    gigTitle
  } = req.body;

  if (!threadId || !text) {
    return res.status(400).json({ error: 'Thread ID and text are required.' });
  }

  const db = readDb();
  if (!db.marketplaceMessages) db.marketplaceMessages = {};
  if (!db.marketplaceMessages[threadId]) db.marketplaceMessages[threadId] = [];

  const newMsg = {
    id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    senderId: req.user.id,
    senderName: req.user.name || 'User',
    receiverId: receiverId || null,
    receiverName: receiverName || null,
    gigId: gigId || null,
    gigTitle: gigTitle || null,
    text: text.trim(),
    timestamp: new Date().toISOString()
  };

  db.marketplaceMessages[threadId].push(newMsg);
  writeDb(db);

  return res.json({ message: 'Message sent', thread: db.marketplaceMessages[threadId], newMsg });
});

// Get chat thread messages
router.get('/chat/:threadId', authenticateToken, (req, res) => {
  const db = readDb();
  const thread = (db.marketplaceMessages && db.marketplaceMessages[req.params.threadId]) || [];
  return res.json({ thread });
});

export default router;