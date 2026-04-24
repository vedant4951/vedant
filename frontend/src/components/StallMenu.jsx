import React, { useEffect, useState } from 'react';

const StallMenu = ({ stallId, API_BASE, addToCart }) => {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/stalls/${stallId}/menu`);
        const data = await response.json();
        setMenu(data);
      } catch (err) {
        console.error("Failed to fetch stall menu:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, [stallId, API_BASE]);

  if (loading) return <div className="p-8 text-center animate-pulse">Loading Stall Delights...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-20">
      {menu.map((item) => (
        <div key={item.id} className="bg-slate-800/40 border border-slate-700/50 rounded-3xl overflow-hidden group hover:border-emerald-500/30 transition-all duration-300">
          <div className="h-40 overflow-hidden relative">
            <img 
              src={item.image_url} 
              alt={item.name} 
              onError={(e) => {
                e.target.onerror = null; // Prevent infinite loop if placeholder also fails
                e.target.src = 'https://via.placeholder.com/500?text=Item+Unavailable';
              }}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full text-emerald-400 font-mono font-bold text-sm">
              ₹{item.price}
            </div>
          </div>
          <div className="p-5">
            <h4 className="font-bold text-lg mb-1">{item.name}</h4>
            <p className="text-slate-400 text-xs leading-relaxed mb-4">{item.description}</p>
            <button
              onClick={() => addToCart(item)}
              className="w-full bg-slate-700 hover:bg-emerald-500 hover:text-slate-950 py-3 rounded-2xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 group/btn"
            >
              <span>Add to Cart</span>
              <svg className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StallMenu;
