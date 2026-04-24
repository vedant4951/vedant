import React, { useState, useEffect } from 'react';
import OrderRouteMap from './components/OrderRouteMap';
import StallMenu from './components/StallMenu';
import Cart from './components/Cart';

const API_BASE = 'http://127.0.0.1:8000';

function App() {
  const [currentTicket, setCurrentTicket] = useState('');
  const [routingInfo, setRoutingInfo] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [orderReady, setOrderReady] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login', 'stalls', 'menu', 'status'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [finalWaitTime, setFinalWaitTime] = useState(0);
  
  // Cart State
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedStall, setSelectedStall] = useState('concourse-a');

  // Demo Magic logic removed here and moved into OrderRouteMap for live countdown

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_number: currentTicket }),
      });

      if (response.ok) {
        const data = await response.json();
        setRoutingInfo(data);
        setCurrentScreen('stalls');
      } else {
        setError('Invalid ticket number. Please try TKT101 or DEMO99.');
      }
    } catch (err) {
      setError('Connection error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    const total_price = cart.reduce((sum, item) => sum + item.price * item.quantity, 0) * 1.08;
    
    try {
      // Calculate total wait time (Stall Wait + Cart Impact)
      const stallWaitResponse = await fetch(`${API_BASE}/api/stalls/${selectedStall}/wait-time`);
      const stallWaitData = await stallWaitResponse.json();
      const stallWait = stallWaitData.wait_time;

      const totalPrepItems = cart.filter(item => item.prep_time !== 0).reduce((sum, item) => sum + item.quantity, 0);
      const orderImpactTime = totalPrepItems === 0 ? 0 : 5 + (totalPrepItems - 1) * 2.5;
      
      const estimatedMinutes = stallWait + orderImpactTime;
      setFinalWaitTime(estimatedMinutes);

      const response = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket_number: currentTicket,
          stall_id: selectedStall,
          items: cart,
          total_price: total_price
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setActiveOrder(data);
        setCart([]);
        setCartOpen(false);
        setCurrentScreen('status');
      }
    } catch (err) {
      console.error('Order failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans selection:bg-emerald-500/30">
      {/* Live Boundary LED Effect */}
      <div className="fixed inset-0 pointer-events-none z-[50] border-[4px] border-transparent animate-boundary opacity-40"></div>

      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-emerald-600 rounded-full blur-[150px]" />
        <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-emerald-800 rounded-full blur-[150px]" />
      </div>

      <Cart 
        isOpen={cartOpen} 
        onClose={() => setCartOpen(false)} 
        cart={cart} 
        updateQuantity={updateQuantity} 
        placeOrder={handlePlaceOrder}
        loading={loading}
        stallId={selectedStall}
        API_BASE={API_BASE}
      />

      <div className="relative max-w-md mx-auto min-h-screen flex flex-col px-6 py-8">
        
        {/* Header */}
        <header className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black tracking-tighter italic text-white uppercase flex items-center gap-2">
              <span className="text-emerald-400">🏏</span> Cricket Bites
            </h1>
            <p className="text-emerald-500/60 text-[10px] font-bold tracking-widest uppercase">Pavilion Express</p>
          </div>
          {currentScreen !== 'login' && (
            <button 
              onClick={() => setCartOpen(true)}
              className="relative p-3 bg-slate-800 rounded-2xl hover:bg-slate-700 transition-colors group"
            >
              <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-bounce">
                  {cart.reduce((a, b) => a + b.quantity, 0)}
                </span>
              )}
            </button>
          )}
        </header>

        {/* Screen 1: Login */}
        {currentScreen === 'login' && (
          <div className="flex-1 flex flex-col justify-center transition-all duration-700">
            <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 shadow-2xl">
              <h2 className="text-2xl font-bold mb-2">Welcome, Fan!</h2>
              <p className="text-slate-400 mb-8 text-sm leading-relaxed">Enter your ticket number to view stalls and skip the line.</p>
              
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2 ml-1">Ticket Number</label>
                  <input
                    type="text"
                    value={currentTicket}
                    onChange={(e) => setCurrentTicket(e.target.value.toUpperCase())}
                    placeholder="e.g. TKT101, DEMO99"
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-600"
                    required
                  />
                </div>
                {error && <p className="text-red-400 text-xs px-2">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {loading ? 'Validating...' : 'See Stalls'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Screen 2: Stalls Selection */}
        {currentScreen === 'stalls' && (
          <div className="flex-1 transition-all duration-500">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 uppercase tracking-tight">
              <span className="w-1 h-6 bg-emerald-500 rounded-full"></span>
              Pick a Food Stall
            </h2>
            <div className="space-y-4">
              {[
                { id: 'classic-grill', name: 'The Outfield Grill', desc: 'Innings break burgers & dogs', color: 'from-emerald-700 to-emerald-900' },
                { id: 'pizza-pavilion', name: 'Pizza Pavilion', desc: 'Boundary-side fresh slices', color: 'from-red-700 to-red-900' },
                { id: 'healthy-bites', name: 'V.I.P. Lounge', desc: 'Premium bowls & sparkling water', color: 'from-slate-700 to-slate-900' }
              ].map(stall => (
                <button
                  key={stall.id}
                  onClick={() => { setSelectedStall(stall.id); setCurrentScreen('menu'); }}
                  className={`w-full text-left bg-gradient-to-br ${stall.color} p-6 rounded-3xl shadow-xl hover:scale-[1.02] transition-transform group`}
                >
                  <h3 className="text-lg font-black uppercase mb-1">{stall.name}</h3>
                  <p className="text-white/60 text-xs font-medium">{stall.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Screen 3: Stall Menu */}
        {currentScreen === 'menu' && (
          <div className="flex-1 transition-opacity duration-500">
            <button 
              onClick={() => setCurrentScreen('stalls')}
              className="mb-6 flex items-center gap-2 text-slate-500 text-xs font-bold uppercase hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
              Back to Stalls
            </button>
            <StallMenu stallId={selectedStall} API_BASE={API_BASE} addToCart={addToCart} />
          </div>
        )}

        {/* Screen 4: Status */}
        {currentScreen === 'status' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center transition-all duration-500">
            <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-2xl shadow-emerald-500/40">
              <svg className="w-10 h-10 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
            </div>
            
            <h2 className="text-3xl font-black mb-2 uppercase tracking-tight">Success!</h2>
            <p className="text-slate-400 text-sm mb-6">Your order is being prepared.</p>
            
            <div className="w-full mb-8">
               <OrderRouteMap 
                  orderId={activeOrder?.order_id} 
                  API_BASE={API_BASE} 
                  estimatedMinutes={finalWaitTime}
               />
            </div>

            <button
              onClick={() => setCurrentScreen('stalls')}
              className="text-slate-500 hover:text-white font-bold text-[10px] uppercase tracking-widest transition-colors"
            >
              Back to Marketplace
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
