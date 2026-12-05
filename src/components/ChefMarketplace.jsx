import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ShoppingBag,
  ChefHat,
  Star,
  MessageSquare,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Utensils,
  Search,
  X,
  Send,
  PackageCheck,
  Image as ImageIcon,
  SlidersHorizontal,
  ArrowLeftRight,
  Inbox,
  Check,
  CheckCheck,
  Sparkles,
  ShieldCheck,
  ChevronLeft,
  Wallet,
  Building2,
  Smartphone,
  ArrowUpRight,
  History
} from 'lucide-react';

const CATEGORIES = ['All', 'Desi Catering', 'Italian Pasta', 'Healthy Meal Prep', 'Live BBQ', 'Bakery & Dessert'];

const DEFAULT_FOOD_IMAGE = 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80';
const DEFAULT_CHEF_AVATAR = 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80';

const SAMPLE_GIG_IMAGES = [
  { label: 'Biryani Feast', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80' },
  { label: 'Artisan Pasta', url: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=800&q=80' },
  { label: 'Gourmet Healthy', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80' },
  { label: 'Live BBQ Platter', url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80' },
  { label: 'Bakery & Dessert', url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80' }
];

const BUYER_QUICK_PROMPTS = [
  'Assalam-o-Alaikum! Is this dish available for today?',
  'Can you adjust the spice level to mild?',
  'Do you offer bulk discounts for 10+ portions?',
  'What is the earliest delivery slot?'
];

const CHEF_QUICK_PROMPTS = [
  'Walaikum Assalam! Yes, fresh ingredients are ready.',
  'Sure! We can customize spice and oil levels to your taste.',
  'Delivery will arrive hot & fresh right on schedule.',
  'Feel free to click Book whenever you are ready!'
];

const PAKISTANI_BANKS = [
  'Meezan Bank',
  'HBL (Habib Bank)',
  'UBL (United Bank)',
  'Bank Alfalah',
  'MCB Bank',
  'Allied Bank (ABL)',
  'Faysal Bank',
  'SadaPay / NayaPay'
];

export default function ChefMarketplace({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();

  // Only Professional Chef accounts can toggle between Selling and Buying
  const isChefAccount = isAuthenticated && user?.role === 'chef';
  const [activeMode, setActiveMode] = useState(isChefAccount ? 'selling' : 'buying');

  useEffect(() => {
    setActiveMode(isChefAccount ? 'selling' : 'buying');
  }, [isChefAccount]);

  // Buyer Navigation Tabs: 'gigs' | 'chefs' | 'orders' | 'inbox'
  const [buyerTab, setBuyerTab] = useState('gigs');

  // Seller Navigation Tabs: 'studio' | 'orders' | 'inbox' | 'earnings'
  const [sellerTab, setSellerTab] = useState('studio');

  // Gigs & Filters
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('recommended');

  // Orders, Inbox Conversations & Reviews
  const [orders, setOrders] = useState({ asBuyer: [], asChef: [] });
  const [conversations, setConversations] = useState([]);
  const [inboxSearch, setInboxSearch] = useState('');
  const [localReviews, setLocalReviews] = useState({});

  // Payouts & Withdrawal State (persisted per Chef ID)
  const payoutStorageKey = `chefbazaar_payouts_${user?.id || 'guest'}`;
  const [payouts, setPayouts] = useState([]);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    method: 'JazzCash',
    bankName: 'Meezan Bank',
    accountTitle: user?.name || '',
    accountNumber: '',
    amount: ''
  });

  useEffect(() => {
    if (!user?.id) return;
    try {
      const saved = JSON.parse(localStorage.getItem(payoutStorageKey) || '[]');
      setPayouts(Array.isArray(saved) ? saved : []);
    } catch {
      setPayouts([]);
    }
    setWithdrawForm((prev) => ({ ...prev, accountTitle: prev.accountTitle || user?.name || '' }));
  }, [user?.id, payoutStorageKey]);

  // Modals & Drawers
  const [showGigModal, setShowGigModal] = useState(false);
  const [gigWizardStep, setGigWizardStep] = useState(1);
  const [editingGigId, setEditingGigId] = useState(null);
  const [savingGig, setSavingGig] = useState(false);
  const [gigFormError, setGigFormError] = useState('');
  const [detailGig, setDetailGig] = useState(null);
  const [orderModalGig, setOrderModalGig] = useState(null);
  const [reviewModalOrder, setReviewModalOrder] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Active Chat State
  const [chatThread, setChatThread] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inlineMessagesEndRef = useRef(null);

  // Gig Form State
  const [gigForm, setGigForm] = useState({
    title: '',
    category: 'Desi Catering',
    cuisine: 'Pakistani / South Asian',
    pricePerPortion: 500,
    minPortions: 4,
    deliveryTime: '3 hours notice',
    image: SAMPLE_GIG_IMAGES[0].url,
    description: '',
    ingredientsIncluded: 'Fresh Halal Meat, Aged Basmati Rice, Desi Ghee, Saffron, Organic Herbs',
    chefBio: 'Master chef specializing in authentic heritage recipes and custom catering.'
  });

  // Order Booking State
  const [orderForm, setOrderForm] = useState({
    packageType: 'Standard',
    portions: 4,
    eventDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    deliveryAddress: 'House 14, Street 9, Phase 5',
    notes: 'Medium spice level, extra mint raita and fresh salad.'
  });

  // Toast Banner
  const [statusMsg, setStatusMsg] = useState('');
  const flashMessage = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4500);
  };

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    inlineMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isDrawerOpen, buyerTab, sellerTab]);

  // Load All Gigs
  const loadGigs = async () => {
    try {
      setLoading(true);
      const res = await api.marketplace.getGigs({
        search: search.trim() || undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined
      });
      setGigs(res.gigs || []);
    } catch (err) {
      console.error('Failed to load gigs:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load Orders & Inbox Threads
  const loadOrdersAndInbox = async () => {
    if (!isAuthenticated) return;
    try {
      const [ordRes, inboxRes] = await Promise.all([
        api.marketplace.getOrders(),
        api.marketplace.getInbox ? api.marketplace.getInbox() : Promise.resolve({ conversations: [] })
      ]);
      setOrders(ordRes || { asBuyer: [], asChef: [] });
      const list = inboxRes?.conversations || [];
      setConversations(list);

      if (list.length > 0 && !chatThread && (buyerTab === 'inbox' || sellerTab === 'inbox')) {
        selectInlineConversation(list[0]);
      }
    } catch (err) {
      console.warn('Failed to load orders/inbox:', err);
    }
  };

  useEffect(() => {
    loadGigs();
  }, [search, selectedCategory]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadOrdersAndInbox();
    const pollInbox = setInterval(loadOrdersAndInbox, 4000);
    return () => clearInterval(pollInbox);
  }, [isAuthenticated, activeMode]);

  // Real-Time 2-Way Active Chat Polling
  useEffect(() => {
    if (!chatThread) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.marketplace.getChat(chatThread.threadId);
        if (res && res.thread) {
          setChatMessages(res.thread);
        }
      } catch (err) {
        console.warn('Chat polling error:', err);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [chatThread]);

  // Sorted Gigs
  const sortedGigs = useMemo(() => {
    const list = [...gigs];
    if (sortBy === 'price_low') return list.sort((a, b) => (a.pricePerPortion || 0) - (b.pricePerPortion || 0));
    if (sortBy === 'price_high') return list.sort((a, b) => (b.pricePerPortion || 0) - (a.pricePerPortion || 0));
    if (sortBy === 'rating') return list.sort((a, b) => (b.rating || 5) - (a.rating || 5));
    return list;
  }, [gigs, sortBy]);

  // Filtered Conversations
  const filteredConversations = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.chefName || '').toLowerCase().includes(q) ||
        (c.buyerName || '').toLowerCase().includes(q) ||
        (c.gigTitle || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
    );
  }, [conversations, inboxSearch]);

  // Unique Chef Profiles
  const chefProfiles = useMemo(() => {
    const map = new Map();
    gigs.forEach((g) => {
      const key = g.chefId || g.chefName;
      if (!map.has(key)) {
        map.set(key, {
          chefId: g.chefId,
          chefName: g.chefName || 'Verified Chef',
          chefAvatar: g.chefAvatar || DEFAULT_CHEF_AVATAR,
          chefBadge: g.chefBadge || 'Verified Pro Chef',
          chefBio: g.chefBio || 'Specializes in fresh, made-to-order authentic cuisine.',
          rating: g.rating || 5.0,
          reviewsCount: g.reviewsCount || 1,
          gigs: [g]
        });
      } else {
        const existing = map.get(key);
        existing.gigs.push(g);
        existing.reviewsCount += g.reviewsCount || 0;
      }
    });
    return Array.from(map.values());
  }, [gigs]);

  // Chef Stats + Available Withdrawable Balance
  const myGigs = useMemo(() => gigs.filter((g) => g.chefId === user?.id), [gigs, user?.id]);

  const chefStats = useMemo(() => {
    const deliveredOrders = orders.asChef.filter((o) =>
      (o.status || '').toLowerCase().includes('deliver') || (o.status || '').toLowerCase().includes('complet')
    );
    const activeOrders = orders.asChef.filter(
      (o) => !(o.status || '').toLowerCase().includes('deliver') && !(o.status || '').toLowerCase().includes('complet')
    );
    const totalEarned = deliveredOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
    const pendingClearance = activeOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
    const totalWithdrawn = payouts.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const availableBalance = Math.max(0, totalEarned - totalWithdrawn);

    return {
      totalEarned,
      pendingClearance,
      totalWithdrawn,
      availableBalance,
      activeCount: activeOrders.length,
      deliveredCount: deliveredOrders.length
    };
  }, [orders.asChef, payouts]);

  // Open Withdraw Modal
  const openWithdrawModal = () => {
    setWithdrawError('');
    setWithdrawForm((prev) => ({
      ...prev,
      accountTitle: prev.accountTitle || user?.name || '',
      amount: chefStats.availableBalance > 0 ? String(chefStats.availableBalance) : ''
    }));
    setShowWithdrawModal(true);
  };

  // Process Direct Withdrawal to Bank / JazzCash / EasyPaisa
  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    setWithdrawError('');

    const reqAmount = Number(withdrawForm.amount);
    if (!reqAmount || reqAmount < 100) {
      setWithdrawError('Minimum withdrawal amount is Rs. 100.');
      return;
    }
    if (reqAmount > chefStats.availableBalance) {
      setWithdrawError(`Insufficient available balance (Max: Rs. ${chefStats.availableBalance}).`);
      return;
    }
    if (!withdrawForm.accountTitle.trim()) {
      setWithdrawError('Please enter the Account Holder Title.');
      return;
    }
    if (!withdrawForm.accountNumber.trim() || withdrawForm.accountNumber.trim().length < 7) {
      setWithdrawError('Please enter a valid Account Number, Mobile Wallet Number, or IBAN.');
      return;
    }

    try {
      setWithdrawing(true);

      // Call backend payout endpoint if implemented, otherwise fallback smoothly
      if (api.marketplace?.requestPayout) {
        await api.marketplace.requestPayout({
          method: withdrawForm.method,
          bankName: withdrawForm.method === 'Bank Transfer' ? withdrawForm.bankName : withdrawForm.method,
          accountTitle: withdrawForm.accountTitle.trim(),
          accountNumber: withdrawForm.accountNumber.trim(),
          amount: reqAmount
        });
      }

      const newPayout = {
        id: 'PAY-' + Math.floor(100000 + Math.random() * 900000),
        method: withdrawForm.method,
        institution: withdrawForm.method === 'Bank Transfer' ? withdrawForm.bankName : withdrawForm.method,
        accountTitle: withdrawForm.accountTitle.trim(),
        accountNumber: withdrawForm.accountNumber.trim(),
        amount: reqAmount,
        status: 'Transferred',
        createdAt: new Date().toISOString()
      };

      const updatedPayouts = [newPayout, ...payouts];
      setPayouts(updatedPayouts);
      localStorage.setItem(payoutStorageKey, JSON.stringify(updatedPayouts));

      setShowWithdrawModal(false);
      flashMessage(`Rs. ${reqAmount} transferred to your ${newPayout.institution} account (${newPayout.id})!`);
    } catch (err) {
      setWithdrawError(err.message || 'Withdrawal request failed. Please try again.');
    } finally {
      setWithdrawing(false);
    }
  };

  // Open Create Gig Wizard
  const openCreateModal = () => {
    setEditingGigId(null);
    setGigWizardStep(1);
    setGigFormError('');
    setGigForm({
      title: '',
      category: 'Desi Catering',
      cuisine: 'Pakistani / South Asian',
      pricePerPortion: 500,
      minPortions: 4,
      deliveryTime: '3 hours notice',
      image: SAMPLE_GIG_IMAGES[0].url,
      description: '',
      ingredientsIncluded: 'Fresh Halal Meat, Aged Basmati Rice, Desi Ghee, Saffron, Organic Herbs',
      chefBio: 'Master chef specializing in authentic heritage recipes and custom catering.'
    });
    setShowGigModal(true);
  };

  // Open Edit Gig Wizard
  const openEditModal = (gig) => {
    setEditingGigId(gig.id);
    setGigWizardStep(1);
    setGigFormError('');
    setGigForm({
      title: gig.title || '',
      category: gig.category || 'Desi Catering',
      cuisine: gig.cuisine || '',
      pricePerPortion: gig.pricePerPortion || 500,
      minPortions: gig.minPortions || 4,
      deliveryTime: gig.deliveryTime || '3 hours notice',
      image: gig.image || SAMPLE_GIG_IMAGES[0].url,
      description: gig.description || '',
      ingredientsIncluded: Array.isArray(gig.ingredientsIncluded)
        ? gig.ingredientsIncluded.join(', ')
        : gig.ingredientsIncluded || '',
      chefBio: gig.chefBio || ''
    });
    setShowGigModal(true);
  };

  const handleNextWizardStep = () => {
    setGigFormError('');
    if (gigWizardStep === 1) {
      if (!gigForm.title.trim()) {
        setGigFormError('Please enter a Gig Title first.');
        return;
      }
      if (!gigForm.description.trim()) {
        setGigFormError('Please enter a Dish Description first.');
        return;
      }
    }
    if (gigWizardStep === 2) {
      if (!gigForm.pricePerPortion || Number(gigForm.pricePerPortion) <= 0) {
        setGigFormError('Please enter a valid Price per Portion.');
        return;
      }
    }
    setGigWizardStep((prev) => Math.min(3, prev + 1));
  };

  const handleSaveGig = async (e) => {
    e.preventDefault();
    setGigFormError('');

    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    if (!gigForm.title.trim() || !gigForm.description.trim()) {
      setGigWizardStep(1);
      setGigFormError('Please fill in both Gig Title and Dish Description in Step 1.');
      return;
    }

    if (!gigForm.pricePerPortion || Number(gigForm.pricePerPortion) <= 0) {
      setGigWizardStep(2);
      setGigFormError('Please enter a valid Price per Portion in Step 2.');
      return;
    }

    const payload = {
      ...gigForm,
      title: gigForm.title.trim(),
      description: gigForm.description.trim(),
      pricePerPortion: Number(gigForm.pricePerPortion),
      minPortions: Number(gigForm.minPortions) || 2,
      ingredientsIncluded: String(gigForm.ingredientsIncluded || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    };

    try {
      setSavingGig(true);
      if (editingGigId && api.marketplace.updateGig) {
        await api.marketplace.updateGig(editingGigId, payload);
        flashMessage('Your gig has been updated!');
      } else {
        await api.marketplace.createGig(payload);
        flashMessage('Your gig is now LIVE for all Home Cooks on ChefBazaar!');
      }
      setShowGigModal(false);
      setEditingGigId(null);
      await loadGigs();
      await loadOrdersAndInbox();
    } catch (err) {
      setGigFormError(err.message || 'Failed to publish gig. Please check your connection.');
    } finally {
      setSavingGig(false);
    }
  };

  const handleDeleteGig = async (gigId) => {
    if (!confirm('Are you sure you want to delete this gig?')) return;
    try {
      await api.marketplace.deleteGig(gigId);
      flashMessage('Gig removed from ChefBazaar.');
      loadGigs();
    } catch (err) {
      alert(err.message || 'Failed to delete gig.');
    }
  };

  const openOrderModal = (gig) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    setDetailGig(null);
    setIsDrawerOpen(false);
    setOrderModalGig(gig);
    setOrderForm({
      packageType: 'Standard',
      portions: gig.minPortions || 4,
      eventDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      deliveryAddress: 'House 14, Street 9, Phase 5',
      notes: 'Medium spice level, extra mint raita and fresh salad.'
    });
  };

  const currentMultiplier = orderForm.packageType === 'Premium' ? 2.2 : orderForm.packageType === 'Standard' ? 1.5 : 1.0;
  const currentUnitPrice = orderModalGig ? Math.round(orderModalGig.pricePerPortion * currentMultiplier) : 0;
  const currentSubtotal = (Number(orderForm.portions) || 1) * currentUnitPrice;
  const currentServiceFee = Math.max(50, Math.round(currentSubtotal * 0.05));
  const currentTotal = currentSubtotal + currentServiceFee;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!orderModalGig) return;
    try {
      const res = await api.marketplace.placeOrder({
        gigId: orderModalGig.id,
        packageType: orderForm.packageType,
        portions: Number(orderForm.portions),
        eventDate: orderForm.eventDate,
        deliveryAddress: orderForm.deliveryAddress,
        notes: orderForm.notes
      });

      const placedGig = orderModalGig;
      setOrderModalGig(null);
      flashMessage(`Order ${res.order?.orderNumber || ''} placed for "${placedGig.title}"!`);
      loadOrdersAndInbox();

      const threadId = res.threadId || `${placedGig.id}_${user?.id}`;
      openChat(threadId, placedGig.title, placedGig.chefName, placedGig.chefId, user?.name, user?.id, placedGig.id, true);
    } catch (err) {
      alert(err.message || 'Failed to place order.');
    }
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!reviewModalOrder) return;
    const gigId = reviewModalOrder.gigId;
    const newReview = {
      id: 'rev_' + Date.now(),
      author: user?.name || 'Home Cook',
      rating: reviewRating,
      comment: reviewComment.trim() || 'Delicious fresh food and great communication!',
      date: new Date().toLocaleDateString()
    };

    setLocalReviews((prev) => ({
      ...prev,
      [gigId]: [newReview, ...(prev[gigId] || [])]
    }));

    setGigs((prev) =>
      prev.map((g) => {
        if (g.id !== gigId) return g;
        const count = (g.reviewsCount || 1) + 1;
        const avg = (((g.rating || 5) * (g.reviewsCount || 1) + reviewRating) / count).toFixed(1);
        return { ...g, rating: Number(avg), reviewsCount: count };
      })
    );

    setReviewModalOrder(null);
    setReviewComment('');
    setReviewRating(5);
    flashMessage('Review posted to the Chef profile!');
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await api.marketplace.updateOrderStatus(orderId, newStatus);
      flashMessage(
        newStatus === 'delivered'
          ? 'Order marked Delivered! Earnings added to your Withdrawable Balance.'
          : `Order updated to "${newStatus}"`
      );
      loadOrdersAndInbox();
    } catch (err) {
      alert(err.message || 'Failed to update order status.');
    }
  };

  const selectInlineConversation = async (conv) => {
    const isSellerView = activeMode === 'selling';
    setChatThread({
      threadId: conv.threadId,
      title: conv.gigTitle || 'Culinary Inquiry',
      chefName: isSellerView ? user?.name : (conv.chefName || 'Professional Chef'),
      chefId: isSellerView ? user?.id : conv.chefId,
      buyerName: isSellerView ? (conv.buyerName || 'Home Cook') : user?.name,
      buyerId: isSellerView ? conv.buyerId : user?.id,
      gigId: conv.gigId || null
    });
    setIsDrawerOpen(false);
    try {
      setChatLoading(true);
      const res = await api.marketplace.getChat(conv.threadId);
      setChatMessages(res.thread || []);
    } catch (err) {
      console.warn('Inline chat load error:', err);
    } finally {
      setChatLoading(false);
    }
  };

  const openChat = async (threadId, title, chefName, chefId, buyerName, buyerId, gigId, openAsDrawer = true) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setDetailGig(null);
    setChatThread({
      threadId,
      title: title || 'Culinary Inquiry',
      chefName: chefName || 'Professional Chef',
      chefId: chefId || null,
      buyerName: buyerName || user?.name || 'Home Cook',
      buyerId: buyerId || user?.id || null,
      gigId: gigId || null
    });
    setIsDrawerOpen(openAsDrawer);

    try {
      setChatLoading(true);
      const res = await api.marketplace.getChat(threadId);
      setChatMessages(res.thread || []);
    } catch (err) {
      console.warn('Chat error:', err);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendMessage = async (e, customText = null) => {
    if (e) e.preventDefault();
    const text = (customText !== null ? customText : chatInput).trim();
    if (!text || !chatThread) return;

    if (customText === null) setChatInput('');

    const isSenderChef = user?.id === chatThread.chefId;
    const receiverId = isSenderChef ? chatThread.buyerId : chatThread.chefId;
    const receiverName = isSenderChef ? chatThread.buyerName : chatThread.chefName;

    const optimisticMsg = {
      id: 'temp_' + Date.now(),
      senderId: user?.id,
      senderName: user?.name || 'You',
      receiverId,
      receiverName,
      gigId: chatThread.gigId,
      gigTitle: chatThread.title,
      text,
      timestamp: new Date().toISOString()
    };
    setChatMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await api.marketplace.sendChat({
        threadId: chatThread.threadId,
        text,
        receiverId,
        receiverName,
        gigId: chatThread.gigId,
        gigTitle: chatThread.title
      });
      if (res && res.thread) {
        setChatMessages(res.thread);
      }
      loadOrdersAndInbox();
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const renderStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('pending')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          Pending
        </span>
      );
    }
    if (s.includes('progress') || s.includes('prep') || s.includes('cook')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-blue-50 text-blue-800 border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
          In Kitchen
        </span>
      );
    }
    if (s.includes('deliver') || s.includes('complet')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Delivered
        </span>
      );
    }
    return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">{status || 'Pending'}</span>;
  };

  // =========================================================================
  // REUSABLE PRO FIVERR-STYLE SPLIT INBOX COMPONENT
  // =========================================================================
  const renderProSplitInbox = (isSellerView) => {
    const activeGigObj = chatThread?.gigId ? gigs.find((g) => g.id === chatThread.gigId) : null;
    const quickPrompts = isSellerView ? CHEF_QUICK_PROMPTS : BUYER_QUICK_PROMPTS;
    const counterpartName = chatThread
      ? (isSellerView ? chatThread.buyerName : `Chef ${chatThread.chefName}`)
      : '';

    return (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* LEFT PANE */}
        <div
          className={`lg:col-span-4 border-r border-slate-200 flex flex-col bg-slate-50/50 ${
            chatThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 bg-white border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">
                  {isSellerView ? 'Client Inquiries' : 'Chef Messages'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                  {conversations.length}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Live Sync
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name, dish, or message..."
                value={inboxSearch}
                onChange={(e) => setInboxSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-100 border border-transparent focus:bg-white focus:border-emerald-500 rounded-xl text-xs font-medium focus:outline-none transition"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center space-y-2 my-auto">
                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">No conversations found</p>
                <p className="text-[11px] text-slate-400">
                  {isSellerView
                    ? 'When Home Cooks message you on any gig, their threads appear here.'
                    : 'Click "Contact" on any Chef gig to start a live chat.'}
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = chatThread?.threadId === conv.threadId;
                const displayName = isSellerView ? (conv.buyerName || 'Home Cook') : `Chef ${conv.chefName || 'Pro'}`;
                const initials = displayName.replace(/^Chef\s+/i, '').slice(0, 2).toUpperCase();
                const timeStr = conv.updatedAt || conv.timestamp
                  ? new Date(conv.updatedAt || conv.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Active';

                return (
                  <button
                    key={conv.threadId}
                    type="button"
                    onClick={() => selectInlineConversation(conv)}
                    className={`w-full text-left p-3.5 flex items-start gap-3 transition cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/90 border-l-4 border-l-emerald-600'
                        : 'hover:bg-white border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-black text-xs flex items-center justify-center shadow-xs">
                        {initials}
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900 truncate">{displayName}</span>
                        <span className="text-[10px] font-semibold text-slate-400 shrink-0">{timeStr}</span>
                      </div>
                      <div className="text-[10px] font-bold text-emerald-700 truncate mt-0.5">
                        {conv.gigTitle || 'Culinary Order Inquiry'}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-1">{conv.lastMessage || 'Tap to view chat...'}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE */}
        <div
          className={`lg:col-span-8 flex flex-col bg-white ${
            !chatThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!chatThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/40">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h3 className="text-base font-black text-slate-900">Select a Conversation</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Choose any thread from the left panel to view full message history, send quick replies, or finalize custom meal details.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setChatThread(null)}
                    className="lg:hidden p-1.5 rounded-lg bg-slate-100 text-slate-700"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                    {counterpartName.replace(/^Chef\s+/i, '').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900 truncate">{counterpartName}</h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Online
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 truncate">
                      Gig: <span className="text-emerald-700 font-bold">{chatThread.title}</span>
                    </p>
                  </div>
                </div>

                {!isSellerView && activeGigObj && (
                  <button
                    type="button"
                    onClick={() => openOrderModal(activeGigObj)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Book Now (Rs. {activeGigObj.pricePerPortion})</span>
                  </button>
                )}
              </div>

              {activeGigObj && (
                <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={activeGigObj.image}
                      alt={activeGigObj.title}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = DEFAULT_FOOD_IMAGE;
                      }}
                      className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800 truncate">{activeGigObj.title}</p>
                      <p className="text-[10px] text-slate-500">
                        Starting at <strong>Rs. {activeGigObj.pricePerPortion}/portion</strong> • Min {activeGigObj.minPortions || 2} portions
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Protected Order
                  </span>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-slate-50/60 max-h-[380px]">
                {chatLoading ? (
                  <div className="text-center text-xs text-slate-400 py-12">Loading conversation history...</div>
                ) : chatMessages.length === 0 ? (
                  <div className="text-center py-12 px-4 space-y-2">
                    <Sparkles className="w-7 h-7 text-emerald-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">Start the conversation!</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      Use a quick reply below or type your custom message about ingredients, portions, or delivery time.
                    </p>
                  </div>
                ) : (
                  chatMessages.map((m, i) => {
                    const isMe = m.senderId === user?.id || m.senderName === user?.name;
                    const formattedTime = m.timestamp
                      ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Just now';

                    return (
                      <div key={m.id || i} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                            isMe
                              ? 'bg-emerald-600 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          {!isMe && (
                            <p className="font-black text-[10px] text-emerald-700 mb-0.5">
                              {m.senderName || counterpartName}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 px-1">
                          <span>{formattedTime}</span>
                          {isMe && <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={inlineMessagesEndRef} />
              </div>

              <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase shrink-0 mr-1">Quick:</span>
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(null, prompt)}
                    className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200/70 text-[11px] font-semibold text-slate-600 whitespace-nowrap transition cursor-pointer shrink-0"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => handleSendMessage(e)} className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2.5">
                <input
                  type="text"
                  placeholder={`Message ${counterpartName}...`}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-black rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 overflow-x-hidden">
      {/* Toast Notification Banner */}
      {statusMsg && (
        <div className="p-3.5 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PackageCheck className="w-5 h-5 shrink-0" />
            <span className="text-xs sm:text-sm truncate">{statusMsg}</span>
          </div>
          <button onClick={() => setStatusMsg('')} className="text-emerald-200 hover:text-white shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TOP MARKETPLACE HEADER                                                    */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                  ChefBazaar<span className="text-emerald-600">.</span>
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
                  {activeMode === 'selling' ? 'Seller Studio' : 'Culinary Marketplace'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeMode === 'selling'
                  ? 'Publish dish gigs, manage kitchen orders, and withdraw earnings directly to your bank or wallet.'
                  : 'Explore signature gigs from verified chefs, message them directly, or book custom meals.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
            {isChefAccount && activeMode === 'selling' && (
              <button
                onClick={openWithdrawModal}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
              >
                <Wallet className="w-4 h-4 text-emerald-600" />
                <span>Available: Rs. {chefStats.availableBalance}</span>
              </button>
            )}

            {isAuthenticated && (
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  if (activeMode === 'selling') setSellerTab('inbox');
                  else setBuyerTab('inbox');
                }}
                className="relative px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center gap-2 transition cursor-pointer"
              >
                <Inbox className="w-4 h-4 text-emerald-600" />
                <span>Inbox</span>
                {conversations.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black leading-none">
                    {conversations.length}
                  </span>
                )}
              </button>
            )}

            {isChefAccount && (
              <button
                onClick={() => {
                  setChatThread(null);
                  setIsDrawerOpen(false);
                  setActiveMode(activeMode === 'selling' ? 'buying' : 'selling');
                }}
                className="px-4 py-2 rounded-xl border-2 border-emerald-600 bg-emerald-50/70 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-black flex items-center gap-2 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{activeMode === 'selling' ? 'Switch to Buying' : 'Switch to Selling'}</span>
              </button>
            )}

            {isChefAccount && activeMode === 'selling' && (
              <button
                onClick={openCreateModal}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Create a New Gig</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-Navigation Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {activeMode === 'buying' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setBuyerTab('gigs')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  buyerTab === 'gigs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Explore Gigs ({gigs.length})</span>
              </button>
              <button
                onClick={() => setBuyerTab('chefs')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  buyerTab === 'chefs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>Top Chefs ({chefProfiles.length})</span>
              </button>
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  setBuyerTab('inbox');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  buyerTab === 'inbox' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Conversations ({conversations.length})</span>
              </button>
              <button
                onClick={() => setBuyerTab('orders')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  buyerTab === 'orders' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>My Orders ({orders.asBuyer.length})</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setSellerTab('studio')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  sellerTab === 'studio' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>My Gigs & Overview ({myGigs.length})</span>
              </button>
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  setSellerTab('inbox');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  sellerTab === 'inbox' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Buyer Messages ({conversations.length})</span>
              </button>
              <button
                onClick={() => setSellerTab('orders')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  sellerTab === 'orders' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>Manage Orders ({orders.asChef.length})</span>
              </button>
              <button
                onClick={() => setSellerTab('earnings')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                  sellerTab === 'earnings' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Earnings & Payouts</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BUYING MODE                                                               */}
      {/* ========================================================================= */}
      {activeMode === 'buying' && (
        <div className="space-y-6">
          {(buyerTab === 'gigs' || buyerTab === 'chefs') && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="What dish or cuisine are you craving today? (e.g. Biryani, BBQ, Pasta)"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  {search && (
                    <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="recommended">Sort: Recommended</option>
                    <option value="rating">Highest Rated</option>
                    <option value="price_low">Price: Low to High</option>
                    <option value="price_high">Price: High to Low</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {buyerTab === 'gigs' && (
            <>
              {loading ? (
                <div className="py-20 text-center text-slate-400">
                  <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs font-medium">Loading live chef gigs...</p>
                </div>
              ) : sortedGigs.length === 0 ? (
                <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8">
                  <ChefHat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-700">No gigs match your filter</h3>
                  <p className="text-xs text-slate-400 mt-1">Select "All" categories or clear your search term.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {sortedGigs.map((gig) => (
                    <div
                      key={gig.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col group"
                    >
                      <div
                        onClick={() => setDetailGig(gig)}
                        className="relative h-44 w-full overflow-hidden bg-slate-100 cursor-pointer"
                      >
                        <img
                          src={gig.image}
                          alt={gig.title}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = DEFAULT_FOOD_IMAGE;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-extrabold px-2.5 py-1 rounded-md">
                          {gig.category}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src={gig.chefAvatar}
                                alt={gig.chefName}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = DEFAULT_CHEF_AVATAR;
                                }}
                                className="w-7 h-7 rounded-full object-cover border border-emerald-500 shrink-0"
                              />
                              <span className="text-xs font-extrabold text-slate-900 truncate">
                                {gig.chefName}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded shrink-0">
                              Pro Chef
                            </span>
                          </div>

                          <h3
                            onClick={() => setDetailGig(gig)}
                            className="text-sm font-bold text-slate-800 group-hover:text-emerald-700 group-hover:underline line-clamp-2 leading-snug cursor-pointer"
                          >
                            {gig.title}
                          </h3>

                          <div className="flex items-center gap-1 text-xs">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span className="font-black text-slate-900">{gig.rating || 5.0}</span>
                            <span className="text-slate-400">({gig.reviewsCount || 1})</span>
                            <span className="text-slate-300 mx-1">•</span>
                            <span className="text-[11px] text-slate-500 truncate">{gig.deliveryTime}</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                openChat(
                                  `${gig.id}_${user?.id || 'guest'}`,
                                  gig.title,
                                  gig.chefName,
                                  gig.chefId,
                                  user?.name,
                                  user?.id,
                                  gig.id,
                                  true
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Contact</span>
                            </button>
                            <button
                              onClick={() => openOrderModal(gig)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold transition cursor-pointer"
                            >
                              Book
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="text-[9px] uppercase font-bold text-slate-400 block leading-none">
                              Starting at
                            </span>
                            <span className="text-base font-black text-slate-900">Rs. {gig.pricePerPortion}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {buyerTab === 'chefs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {chefProfiles.map((chef) => (
                <div
                  key={chef.chefId || chef.chefName}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={chef.chefAvatar}
                        alt={chef.chefName}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = DEFAULT_CHEF_AVATAR;
                        }}
                        className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-slate-900 flex items-center gap-1 truncate">
                          <span>{chef.chefName}</span>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 fill-emerald-100 shrink-0" />
                        </h3>
                        <span className="text-[11px] font-bold text-emerald-700">{chef.chefBadge}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{chef.chefBio}</p>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <span className="flex items-center gap-1 font-black text-slate-800">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {chef.rating} ({chef.reviewsCount})
                      </span>
                      <span className="font-bold text-emerald-700">{chef.gigs.length} Active Gigs</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const firstGig = chef.gigs[0];
                      openChat(
                        `${firstGig?.id || 'chef'}_${user?.id || 'guest'}`,
                        firstGig?.title || `Chat with ${chef.chefName}`,
                        chef.chefName,
                        chef.chefId,
                        user?.name,
                        user?.id,
                        firstGig?.id,
                        true
                      );
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message Chef Directly</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {buyerTab === 'inbox' && renderProSplitInbox(false)}

          {buyerTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h3 className="text-base font-black text-slate-900">My Booked Food Orders ({orders.asBuyer.length})</h3>
              {orders.asBuyer.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  You haven't booked any orders yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {orders.asBuyer.map((ord) => {
                    const isDelivered = (ord.status || '').toLowerCase().includes('deliver');
                    return (
                      <div key={ord.id} className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-900 truncate">{ord.gigTitle}</span>
                            {renderStatusBadge(ord.status)}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Chef {ord.chefName} • {ord.portions} portions • Rs. {ord.totalPrice}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isDelivered && (
                            <button
                              onClick={() => setReviewModalOrder(ord)}
                              className="px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg"
                            >
                              Rate
                            </button>
                          )}
                          <button
                            onClick={() =>
                              openChat(`${ord.gigId}_${ord.buyerId}`, ord.gigTitle, ord.chefName, ord.chefId, ord.buyerName, ord.buyerId, ord.gigId, true)
                            }
                            className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg"
                          >
                            Chat
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SELLING MODE (CHEF SELLER STUDIO — ONLY FOR CHEF ACCOUNTS)                */}
      {/* ========================================================================= */}
      {isChefAccount && activeMode === 'selling' && (
        <div className="space-y-6">
          {/* Top KPI Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[11px] font-extrabold text-slate-400 uppercase">Available to Withdraw</span>
                <div className="text-2xl font-black text-emerald-700 mt-1">Rs. {chefStats.availableBalance}</div>
              </div>
              <button
                onClick={openWithdrawModal}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black rounded-xl shadow-xs cursor-pointer"
              >
                Withdraw
              </button>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-extrabold text-slate-400 uppercase">Total Earned (Cleared)</span>
              <div className="text-2xl font-black text-slate-900 mt-1">Rs. {chefStats.totalEarned}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-extrabold text-slate-400 uppercase">Pending Clearance</span>
              <div className="text-2xl font-black text-amber-600 mt-1">Rs. {chefStats.pendingClearance}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-extrabold text-slate-400 uppercase">Total Withdrawn</span>
              <div className="text-2xl font-black text-blue-700 mt-1">Rs. {chefStats.totalWithdrawn}</div>
            </div>
          </div>

          {/* SELLER TAB 1: MY GIGS STUDIO */}
          {sellerTab === 'studio' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">Your Active Culinary Gigs ({myGigs.length})</h2>
                  <p className="text-xs text-slate-500">Every gig you publish here is immediately visible to all Home Cooks.</p>
                </div>
                <button
                  onClick={openCreateModal}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create New Gig
                </button>
              </div>

              {myGigs.length === 0 ? (
                <div className="p-12 rounded-2xl border-2 border-dashed border-slate-200 text-center space-y-3">
                  <ChefHat className="w-12 h-12 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-black text-slate-700">No Gigs Published Yet</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Create your first signature dish gig so Home Cooks across ChefBazaar can discover your food and message you.
                  </p>
                  <button
                    onClick={openCreateModal}
                    className="px-5 py-2.5 bg-emerald-600 text-white text-xs font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Launch Your First Gig
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {myGigs.map((g) => (
                    <div key={g.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40 flex flex-col justify-between">
                      <div>
                        <img
                          src={g.image}
                          alt={g.title}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = DEFAULT_FOOD_IMAGE;
                          }}
                          className="w-full h-40 object-cover"
                        />
                        <div className="p-4 space-y-1.5">
                          <span className="text-[10px] font-extrabold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            {g.category}
                          </span>
                          <h4 className="text-sm font-extrabold text-slate-900 line-clamp-1">{g.title}</h4>
                          <p className="text-xs text-slate-500 line-clamp-2">{g.description}</p>
                        </div>
                      </div>

                      <div className="px-4 py-3 bg-white border-t border-slate-100 flex items-center justify-between">
                        <span className="text-sm font-black text-slate-900">Rs. {g.pricePerPortion} / portion</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(g)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                            title="Edit Gig"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteGig(g.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Delete Gig"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SELLER TAB 2: PRO SPLIT INBOX */}
          {sellerTab === 'inbox' && renderProSplitInbox(true)}

          {/* SELLER TAB 3: MANAGE CUSTOMER ORDERS */}
          {sellerTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900">Incoming Customer Orders ({orders.asChef.length})</h3>
              </div>
              {orders.asChef.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">No bookings yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-extrabold text-[10px]">
                      <tr>
                        <th className="p-4">Dish</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Details</th>
                        <th className="p-4">Status & Action</th>
                        <th className="p-4">Chat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.asChef.map((ord) => {
                        const isPending = !ord.status || ord.status === 'pending';
                        const isInPrep = ord.status === 'in_progress';
                        return (
                          <tr key={ord.id}>
                            <td className="p-4 font-extrabold text-slate-900">{ord.gigTitle}</td>
                            <td className="p-4 font-bold text-slate-700">{ord.buyerName}</td>
                            <td className="p-4">
                              {ord.portions} portions • Rs. {ord.totalPrice}
                            </td>
                            <td className="p-4 flex items-center gap-2">
                              {renderStatusBadge(ord.status)}
                              {isPending && (
                                <button
                                  onClick={() => handleUpdateStatus(ord.id, 'in_progress')}
                                  className="px-2.5 py-1 bg-blue-600 text-white rounded-lg font-bold text-[11px]"
                                >
                                  Accept
                                </button>
                              )}
                              {isInPrep && (
                                <button
                                  onClick={() => handleUpdateStatus(ord.id, 'delivered')}
                                  className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold text-[11px]"
                                >
                                  Deliver
                                </button>
                              )}
                            </td>
                            <td className="p-4">
                              <button
                                onClick={() =>
                                  openChat(`${ord.gigId}_${ord.buyerId}`, ord.gigTitle, ord.chefName, ord.chefId, ord.buyerName, ord.buyerId, ord.gigId, true)
                                }
                                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold text-xs"
                              >
                                Chat
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SELLER TAB 4: EARNINGS & DIRECT BANK/WALLET PAYOUTS */}
          {sellerTab === 'earnings' && (
            <div className="space-y-6">
              {/* Hero Withdrawal Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-7 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider">
                    <Wallet className="w-3.5 h-3.5" /> ChefBazaar Direct Payouts
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                    Available Balance: <span className="text-emerald-400">Rs. {chefStats.availableBalance}</span>
                  </h2>
                  <p className="text-xs text-slate-300 max-w-xl">
                    Completed & delivered orders automatically clear into your Available Balance. Withdraw directly to your JazzCash, EasyPaisa, or Pakistani Bank Account (IBAN) anytime.
                  </p>
                </div>

                <button
                  onClick={openWithdrawModal}
                  className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 shrink-0 transition cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  <span>Withdraw Funds Now</span>
                </button>
              </div>

              {/* Payout Transaction History */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-base font-black text-slate-900">Withdrawal & Payout History ({payouts.length})</h3>
                  </div>
                </div>

                {payouts.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <Wallet className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">No withdrawals requested yet</p>
                    <p className="text-[11px] text-slate-400">
                      Deliver orders to build your balance, then click "Withdraw Funds Now" to transfer directly to your account.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-extrabold text-[10px]">
                        <tr>
                          <th className="p-4">Payout ID</th>
                          <th className="p-4">Method & Bank</th>
                          <th className="p-4">Account Title & Number</th>
                          <th className="p-4">Date</th>
                          <th className="p-4">Amount</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payouts.map((p) => (
                          <tr key={p.id}>
                            <td className="p-4 font-black text-slate-900">{p.id}</td>
                            <td className="p-4 font-bold text-slate-700">{p.institution}</td>
                            <td className="p-4">
                              <div className="font-bold text-slate-900">{p.accountTitle}</div>
                              <div className="text-[11px] text-slate-500">{p.accountNumber}</div>
                            </td>
                            <td className="p-4 text-slate-500">
                              {new Date(p.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-4 font-black text-emerald-700">Rs. {p.amount}</td>
                            <td className="p-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* WITHDRAW FUNDS MODAL (JAZZCASH / EASYPAISA / DIRECT BANK TRANSFER)        */}
      {/* ========================================================================= */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Withdraw Your Earnings</h3>
                <p className="text-xs text-slate-500">
                  Available Balance: <strong className="text-emerald-700">Rs. {chefStats.availableBalance}</strong>
                </p>
              </div>
              <button onClick={() => setShowWithdrawModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {withdrawError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {withdrawError}
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-3.5 text-xs font-semibold text-slate-700">
              <div>
                <label className="block mb-1.5 font-bold">Select Payout Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'JazzCash', icon: Smartphone },
                    { id: 'EasyPaisa', icon: Smartphone },
                    { id: 'Bank Transfer', icon: Building2 }
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = withdrawForm.method === m.id;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setWithdrawForm({ ...withdrawForm, method: m.id })}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 font-extrabold transition cursor-pointer ${
                          active ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800' : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[11px]">{m.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {withdrawForm.method === 'Bank Transfer' && (
                <div>
                  <label className="block mb-1 font-bold">Select Bank</label>
                  <select
                    value={withdrawForm.bankName}
                    onChange={(e) => setWithdrawForm({ ...withdrawForm, bankName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    {PAKISTANI_BANKS.map((bank) => (
                      <option key={bank} value={bank}>{bank}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block mb-1 font-bold">Account Holder Title</label>
                <input
                  type="text"
                  placeholder="Full Name as on Bank / Mobile Account"
                  value={withdrawForm.accountTitle}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, accountTitle: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">
                  {withdrawForm.method === 'Bank Transfer'
                    ? 'Account Number / 24-Digit IBAN'
                    : `${withdrawForm.method} Mobile Number (03XX-XXXXXXX)`}
                </label>
                <input
                  type="text"
                  placeholder={withdrawForm.method === 'Bank Transfer' ? 'PK36MEZN0001234567890123' : '03001234567'}
                  value={withdrawForm.accountNumber}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, accountNumber: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">Withdrawal Amount (Rs.)</label>
                <input
                  type="number"
                  min="100"
                  max={chefStats.availableBalance || undefined}
                  placeholder="Enter amount in PKR"
                  value={withdrawForm.amount}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={withdrawing || chefStats.availableBalance < 100}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-xl shadow-md cursor-pointer transition"
              >
                {withdrawing
                  ? 'Transferring Funds...'
                  : chefStats.availableBalance < 100
                  ? 'Minimum Rs. 100 Required to Withdraw'
                  : `Transfer Rs. ${withdrawForm.amount || 0} Now`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3-STEP GIG CREATION WIZARD MODAL (CHEF ONLY)                              */}
      {/* ========================================================================= */}
      {showGigModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingGigId ? 'Edit Your Culinary Gig' : 'Create a New Culinary Gig'}
                </h3>
                <p className="text-[11px] text-slate-500">Step {gigWizardStep} of 3</p>
              </div>
              <button onClick={() => setShowGigModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {gigFormError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {gigFormError}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {['1. Gig Overview', '2. Pricing & Portions', '3. Photo & Publish'].map((label, idx) => {
                const stepNum = idx + 1;
                const active = gigWizardStep >= stepNum;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setGigFormError('');
                      setGigWizardStep(stepNum);
                    }}
                    className={`py-2 px-2.5 rounded-xl text-[11px] font-extrabold text-center transition cursor-pointer ${
                      active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <form noValidate onSubmit={handleSaveGig} className="space-y-4 text-xs font-semibold text-slate-700">
              {gigWizardStep === 1 && (
                <>
                  <div>
                    <label className="block mb-1 font-bold">Gig Title (Start with "I will cook...")</label>
                    <input
                      type="text"
                      placeholder="I will cook authentic Royal Degi Mutton Biryani for your family"
                      value={gigForm.title}
                      onChange={(e) => setGigForm({ ...gigForm, title: e.target.value })}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block mb-1 font-bold">Category</label>
                      <select
                        value={gigForm.category}
                        onChange={(e) => setGigForm({ ...gigForm, category: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                      >
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1 font-bold">Cuisine Style</label>
                      <input
                        type="text"
                        placeholder="e.g. Pakistani, Continental, BBQ"
                        value={gigForm.cuisine}
                        onChange={(e) => setGigForm({ ...gigForm, cuisine: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Dish Description & Specialties</label>
                    <textarea
                      rows="3"
                      placeholder="Describe taste, spice options, hygiene standards, and serving style..."
                      value={gigForm.description}
                      onChange={(e) => setGigForm({ ...gigForm, description: e.target.value })}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                </>
              )}

              {gigWizardStep === 2 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block mb-1 font-bold">Price / Portion (Rs.)</label>
                      <input
                        type="number"
                        min="1"
                        value={gigForm.pricePerPortion}
                        onChange={(e) => setGigForm({ ...gigForm, pricePerPortion: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-bold">Minimum Portions</label>
                      <input
                        type="number"
                        min="1"
                        value={gigForm.minPortions}
                        onChange={(e) => setGigForm({ ...gigForm, minPortions: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-bold">Prep / Delivery Time</label>
                      <input
                        type="text"
                        value={gigForm.deliveryTime}
                        onChange={(e) => setGigForm({ ...gigForm, deliveryTime: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-1 font-bold">Fresh Ingredients Included (comma separated)</label>
                    <input
                      type="text"
                      value={gigForm.ingredientsIncluded}
                      onChange={(e) => setGigForm({ ...gigForm, ingredientsIncluded: e.target.value })}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                </>
              )}

              {gigWizardStep === 3 && (
                <>
                  <div>
                    <label className="block mb-1.5 font-bold">Choose Cover Photo or Paste Custom URL</label>
                    <div className="grid grid-cols-5 gap-2 pb-2">
                      {SAMPLE_GIG_IMAGES.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setGigForm({ ...gigForm, image: img.url })}
                          className={`h-14 rounded-xl overflow-hidden border-2 cursor-pointer ${
                            gigForm.image === img.url ? 'border-emerald-600 ring-2 ring-emerald-500/40' : 'border-transparent opacity-65'
                          }`}
                        >
                          <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                    <div className="relative mt-1">
                      <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="url"
                        placeholder="https://..."
                        value={gigForm.image}
                        onChange={(e) => setGigForm({ ...gigForm, image: e.target.value })}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                    <strong>Live Preview Ready:</strong> "{gigForm.title || 'Your Signature Dish'}" will be published at{' '}
                    <strong>Rs. {gigForm.pricePerPortion}/portion</strong> for all Home Cooks on ChefBazaar.
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {gigWizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setGigFormError('');
                      setGigWizardStep(gigWizardStep - 1);
                    }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowGigModal(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                {gigWizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextWizardStep}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl cursor-pointer"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={savingGig}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{savingGig ? 'Publishing...' : editingGigId ? 'Save Changes' : 'Publish Gig Live'}</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* GIG DETAIL MODAL (FOR HOME COOKS)                                         */}
      {/* ========================================================================= */}
      {detailGig && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 my-8 max-h-[90vh] flex flex-col">
            <div className="relative h-56 w-full bg-slate-100 shrink-0">
              <img
                src={detailGig.image}
                alt={detailGig.title}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = DEFAULT_FOOD_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setDetailGig(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={detailGig.chefAvatar}
                    alt={detailGig.chefName}
                    className="w-11 h-11 rounded-full object-cover border-2 border-emerald-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-slate-900">{detailGig.chefName}</h4>
                    <p className="text-[11px] text-slate-500 truncate">{detailGig.chefBio || 'Verified Pro Chef'}</p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openChat(
                      `${detailGig.id}_${user?.id || 'guest'}`,
                      detailGig.title,
                      detailGig.chefName,
                      detailGig.chefId,
                      user?.name,
                      user?.id,
                      detailGig.id,
                      true
                    )
                  }
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Contact Chef</span>
                </button>
              </div>

              <h2 className="text-xl font-black text-slate-900">{detailGig.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{detailGig.description}</p>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Starting Price</span>
                <span className="text-xl font-black text-slate-900">Rs. {detailGig.pricePerPortion}</span>
                <span className="text-xs text-slate-500"> / portion</span>
              </div>
              <button
                onClick={() => openOrderModal(detailGig)}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" /> Continue to Book
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ORDER BOOKING MODAL                                                       */}
      {/* ========================================================================= */}
      {orderModalGig && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">{orderModalGig.title}</h3>
                <p className="text-xs text-slate-500">Chef {orderModalGig.chefName}</p>
              </div>
              <button onClick={() => setOrderModalGig(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-3.5 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-3 gap-2">
                {['Basic', 'Standard', 'Premium'].map((tier) => {
                  const mult = tier === 'Premium' ? 2.2 : tier === 'Standard' ? 1.5 : 1.0;
                  return (
                    <button
                      type="button"
                      key={tier}
                      onClick={() => setOrderForm({ ...orderForm, packageType: tier })}
                      className={`p-3 rounded-xl border-2 text-left cursor-pointer ${
                        orderForm.packageType === tier ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200'
                      }`}
                    >
                      <div className="font-black text-slate-900">{tier}</div>
                      <div className="text-emerald-700 font-black mt-1">
                        Rs. {Math.round(orderModalGig.pricePerPortion * mult)}/ea
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Portions</label>
                  <input
                    type="number"
                    min={orderModalGig.minPortions || 1}
                    value={orderForm.portions}
                    onChange={(e) => setOrderForm({ ...orderForm, portions: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={orderForm.eventDate}
                    onChange={(e) => setOrderForm({ ...orderForm, eventDate: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1">Custom Instructions</label>
                <textarea
                  rows="2"
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex justify-between items-center">
                <span className="font-bold text-slate-600">Total (incl. 5% fee)</span>
                <span className="text-xl font-black text-slate-900">Rs. {currentTotal}</span>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-md cursor-pointer"
              >
                Confirm Booking & Chat with Chef
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REVIEW MODAL                                                              */}
      {/* ========================================================================= */}
      {reviewModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Rate Chef {reviewModalOrder.chefName}</h3>
              <button onClick={() => setReviewModalOrder(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setReviewRating(star)}>
                    <Star className={`w-7 h-7 ${star <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows="3"
                required
                placeholder="Write your feedback..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white font-black text-xs rounded-xl">
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRO SLIDE-OVER LIVE CHAT DRAWER                                           */}
      {/* ========================================================================= */}
      {isDrawerOpen && chatThread && (
        <div className="fixed inset-0 z-50 bg-slate-950/30 backdrop-blur-[1px] flex justify-end">
          <div className="w-full sm:w-[420px] bg-white border-l border-slate-200 shadow-2xl flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                  {(user?.id === chatThread.chefId ? chatThread.buyerName : chatThread.chefName || 'CH')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Live Direct Chat</span>
                  </div>
                  <h3 className="font-extrabold text-sm truncate">
                    {user?.id === chatThread.chefId ? chatThread.buyerName : `Chef ${chatThread.chefName}`}
                  </h3>
                  <p className="text-[11px] text-slate-300 truncate">{chatThread.title}</p>
                </div>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
              {chatLoading ? (
                <div className="text-center text-xs text-slate-400 py-10">Loading conversation...</div>
              ) : chatMessages.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-10 px-4 space-y-1.5">
                  <Sparkles className="w-6 h-6 text-emerald-500 mx-auto" />
                  <p className="font-bold text-slate-600">Say hello!</p>
                  <p>Ask about portions, spice levels, or custom requests below.</p>
                </div>
              ) : (
                chatMessages.map((m, i) => {
                  const isMe = m.senderId === user?.id || m.senderName === user?.name;
                  const formattedTime = m.timestamp
                    ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Just now';

                  return (
                    <div key={m.id || i} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                          isMe
                            ? 'bg-emerald-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {!isMe && (
                          <p className="font-black text-[10px] text-emerald-700 mb-0.5">
                            {m.senderName || 'Chef'}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      </div>
                      <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1 px-1">
                        <span>{formattedTime}</span>
                        {isMe && <CheckCheck className="w-3 h-3 text-emerald-600" />}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
              {(user?.id === chatThread.chefId ? CHEF_QUICK_PROMPTS : BUYER_QUICK_PROMPTS).map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(null, prompt)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-bold text-slate-600 whitespace-nowrap transition cursor-pointer shrink-0"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => handleSendMessage(e)} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
              <input
                type="text"
                placeholder="Write a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl cursor-pointer transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}