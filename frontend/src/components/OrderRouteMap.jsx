import React, { useEffect, useState } from 'react';
import { MapContainer, Polyline, Marker, Popup, Rectangle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Helper component to auto-center map
function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

const OrderRouteMap = ({ orderId, API_BASE, estimatedMinutes = 0 }) => {
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(estimatedMinutes * 60);

  // Timer Logic
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Route Data Fetch
  useEffect(() => {
    if (orderId) {
      const fetchRoute = async () => {
        try {
          const response = await fetch(`${API_BASE}/api/route/${orderId}`);
          if (response.ok) {
            const data = await response.json();
            setRouteData(data);
          }
        } catch (err) {
          console.error("Failed to fetch route:", err);
        } finally {
          setLoading(false);
        }
      };
      fetchRoute();
    }
  }, [orderId, API_BASE]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Custom Icons
  const userIcon = L.divIcon({
    className: '',
    html: `<div class="w-8 h-8 bg-blue-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-sm">👤</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  const stallIcon = L.divIcon({
    className: '',
    html: `<div class="w-10 h-10 bg-emerald-500 rounded-xl border-2 border-white shadow-lg flex items-center justify-center text-lg">🍔</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });

  if (loading) return <div className="h-64 flex items-center justify-center bg-slate-800 rounded-3xl text-slate-500 italic">Generating Floor Plan...</div>;
  if (!routeData) return null;

  const bounds = [[0, 0], [1000, 1000]];

  return (
    <div className="space-y-6">
      {/* Timer Display */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-3xl p-6 shadow-xl text-center">
        {timeLeft > 0 ? (
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Estimated Pickup</p>
            <div className="text-5xl font-mono font-black text-emerald-400 tracking-tighter">
              {formatTime(timeLeft)}
            </div>
          </div>
        ) : (
          <div className="animate-bounce text-emerald-400">
            <span className="text-3xl">🔔</span>
            <h3 className="text-2xl font-black uppercase tracking-tighter">Ready for Pickup!</h3>
          </div>
        )}
      </div>

      {/* Indoor Map Section */}
      <div className="relative w-full h-80 rounded-3xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl">
        <MapContainer 
          crs={L.CRS.Simple} 
          bounds={bounds}
          className="w-full h-full bg-slate-950"
          zoomControl={false}
          attributionControl={false}
        >
          <ChangeView center={routeData.start_location} />
          
          {/* Stadium Field Representation */}
          <Rectangle 
            bounds={[[300, 200], [700, 800]]} 
            pathOptions={{ color: '#065f46', fillColor: '#065f46', fillOpacity: 0.3, weight: 2 }} 
          />
          
          {/* Concourse Area */}
          <Rectangle 
            bounds={[[0, 0], [1000, 1000]]} 
            pathOptions={{ color: '#1e293b', weight: 4, fill: false }} 
          />

          {/* Hallways / Concourse Path Decoration */}
          <Rectangle 
            bounds={[[250, 50], [350, 950]]} 
            pathOptions={{ color: '#334155', fillColor: '#334155', fillOpacity: 0.1, weight: 0 }} 
          />

          {/* Navigation Path */}
          <Polyline 
            positions={routeData.path} 
            pathOptions={{ 
              color: '#10b981', 
              weight: 4, 
              dashArray: '10, 10',
              lineCap: 'round'
            }} 
          />

          {/* User Seat */}
          <Marker position={routeData.start_location} icon={userIcon}>
            <Popup>Your Seat</Popup>
          </Marker>

          {/* Target Stall */}
          <Marker position={routeData.end_location} icon={stallIcon}>
            <Popup>Pickup Stall</Popup>
          </Marker>
        </MapContainer>

        {/* Indoor Navigation Overlay */}
        <div className="absolute bottom-4 left-4 right-4 z-[1000] pointer-events-none">
          <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700 p-3 rounded-2xl shadow-xl flex items-center gap-3">
            <div className="p-2 bg-emerald-500 rounded-lg text-slate-950">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7"/></svg>
            </div>
            <p className="text-sm font-bold text-white">{routeData.instructions}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderRouteMap;
