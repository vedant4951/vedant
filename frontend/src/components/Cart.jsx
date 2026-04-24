import React, { useState, useEffect } from 'react';

const Cart = ({ isOpen, onClose, cart, updateQuantity, placeOrder, loading, stallId, API_BASE }) => {
  const [stallWait, setStallWait] = useState(0);
  
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  // Logic: Dynamic Order Impact Calculation (Excluding zero-prep items)
  const totalPrepItems = cart.filter(item => item.prep_time !== 0).reduce((sum, item) => sum + item.quantity, 0);
  const orderImpactTime = totalPrepItems === 0 ? 0 : 5 + (totalPrepItems - 1) * 2.5;

  // Fetch wait time for the current stall
  useEffect(() => {
    if (isOpen && stallId) {
      const fetchWait = async () => {
        try {
          const response = await fetch(`${API_BASE}/api/stalls/${stallId}/wait-time`);
          const data = await response.json();
          setStallWait(data.wait_time);
        } catch (err) {
          console.error("Failed to fetch wait time:", err);
        }
      };
      fetchWait();
    }
  }, [isOpen, stallId, API_BASE]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
      ></div>

      {/* Sidebar */}
      <div className="relative w-full max-w-sm bg-slate-900 border-l border-slate-700 shadow-2xl flex flex-col transition-transform duration-300">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
          <h2 className="text-xl font-black uppercase tracking-tight">Your Cart</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cart.length === 0 ? (
            <div className="text-center py-20 opacity-50 italic">Your cart is empty</div>
          ) : (
            <>
              {/* Wait Time Estimation Section */}
              <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  Pickup Estimation
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Current Queue Wait</span>
                    <span>{stallWait} mins</span>
                  </div>
                  <div className="flex justify-between text-xs text-blue-400">
                    <span>Your Order Impact</span>
                    <span>+{orderImpactTime} mins</span>
                  </div>
                  <div className="flex justify-between text-sm font-black pt-2 border-t border-slate-700">
                    <span>Estimated Ready In</span>
                    <span className="text-emerald-400">~{stallWait + orderImpactTime} mins</span>
                  </div>
                </div>
              </div>

              {/* Cart Items */}
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center bg-slate-800/30 p-4 rounded-2xl border border-slate-800">
                    <div>
                      <h4 className="font-bold text-sm">{item.name}</h4>
                      <p className="text-emerald-500 font-mono text-xs">₹{Math.round(item.price * item.quantity)}</p>
                    </div>
                    <div className="flex items-center gap-3 bg-slate-900 rounded-xl p-1 px-2 border border-slate-700">
                      <button 
                        onClick={() => updateQuantity(item.id, -1)}
                        className="p-1 hover:text-emerald-500 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4"/></svg>
                      </button>
                      <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, 1)}
                        className="p-1 hover:text-emerald-500 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-6 bg-slate-950 border-t border-slate-800 space-y-4">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>₹{Math.round(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Tax (8%)</span>
              <span>₹{Math.round(tax)}</span>
            </div>
            <div className="flex justify-between text-white font-black text-lg pt-2 border-t border-slate-800">
              <span>Total</span>
              <span>₹{Math.round(total)}</span>
            </div>
          </div>

          <button
            disabled={cart.length === 0 || loading}
            onClick={placeOrder}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-4 rounded-2xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
          >
            {loading ? 'Processing...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
