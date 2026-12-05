import React, { useState } from 'react';
import { ShoppingCart, Plus, Check, Trash2, Copy, Printer, Sparkles, CheckCircle2 } from 'lucide-react';

const AISLES = [
  'Produce',
  'Meat & Poultry',
  'Dairy',
  'Grains & Staples',
  'Spices & Herbs',
  'Sauces & Oils',
  'Pantry & Staples'
];

export default function GroceryList({
  groceries = [],
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onClearChecked
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Produce');
  const [amount, setAmount] = useState('1');
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddItem({
      name: name.trim(),
      category,
      amount: amount.trim() || '1'
    });

    setName('');
    setAmount('1');
  };

  const handleCopy = () => {
    if (groceries.length === 0) return;
    const text = groceries
      .map(g => `${g.checked ? '✓' : '□'} ${g.name} (${g.amount}) [${g.category}]`)
      .join('\n');
    navigator.clipboard.writeText(`Ingredo AI Shopping List:\n${text}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const checkedCount = groceries.filter(g => g.checked).length;
  const totalCount = groceries.length;

  // Group by category
  const grouped = groceries.reduce((acc, item) => {
    const cat = item.category || 'Pantry & Staples';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShoppingCart className="w-5 h-5 text-emerald-600" />
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Smart Grocery & Market List</h2>
          </div>
          <p className="text-sm text-slate-500">
            {totalCount === 0
              ? 'Your shopping cart is empty. Add items or click "+ Add to Grocery List" from any recipe!'
              : `${checkedCount} of ${totalCount} items purchased (${Math.round((checkedCount / (totalCount || 1)) * 100)}%)`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {checkedCount > 0 && (
            <button
              onClick={onClearChecked}
              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Purchased ({checkedCount})
            </button>
          )}

          <button
            onClick={handleCopy}
            disabled={totalCount === 0}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
          >
            {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy to Clipboard'}
          </button>

          <button
            onClick={handlePrint}
            disabled={totalCount === 0}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Slip
          </button>
        </div>
      </div>

      {/* Add Item Bar */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-2">
        <input
          type="text"
          required
          placeholder="Add item (e.g. Greek Yogurt, Cilantro)..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 w-full sm:w-auto px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
        />

        <input
          type="text"
          placeholder="Amount (e.g. 500g, 2 pcs)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full sm:w-36 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full sm:w-44 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium"
        >
          {AISLES.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>

        <button
          type="submit"
          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </form>

      {/* Grouped Aisle Checklist */}
      {totalCount === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-base">Grocery list is clear</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            When you browse recipes with missing ingredients, click "Add to Grocery List" and they will be neatly arranged by supermarket aisle here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
                <span>{cat}</span>
                <span className="text-[10px] font-bold text-slate-500">{items.length} items</span>
              </h3>

              <div className="divide-y divide-slate-100">
                {items.map(item => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3 group"
                  >
                    <div
                      onClick={() => onToggleItem(item.id)}
                      className="flex items-center gap-3 cursor-pointer flex-1"
                    >
                      <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                        item.checked
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-300 bg-white group-hover:border-emerald-500'
                      }`}>
                        {item.checked && <Check className="w-3.5 h-3.5" />}
                      </div>

                      <span className={`text-sm font-semibold transition ${
                        item.checked ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}>
                        {item.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-500 px-2 py-0.5 rounded-md bg-slate-100">
                        {item.amount}
                      </span>
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1 text-slate-300 hover:text-rose-500 transition opacity-0 group-hover:opacity-100"
                        title="Delete item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
