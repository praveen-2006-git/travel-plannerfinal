import React from 'react';

export default function PlanPage({ navigate }) {
  const [days, setDays] = React.useState(5);
  const [budget, setBudget] = React.useState(50000);
  const [destination, setDestination] = React.useState('');
  const [travelType, setTravelType] = React.useState('Romantic');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleGeneratePlan = async () => {
    setError('');
    // validate destination
    if (!destination || destination.trim() === '') {
      setError('Please enter a destination before generating the plan.');
      return;
    }
    setLoading(true);
    const plan = { days, budget, destination, travelType };
    try {
      // use local backend when developing
      const API_BASE = (typeof window !== 'undefined' && window.location.hostname === 'localhost') ? 'http://localhost:4000' : '';
      const resp = await fetch(`${API_BASE}/api/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(plan)
      });
      const data = await resp.json();
      if (data && data.itinerary) {
        try { localStorage.setItem('trip_itinerary', JSON.stringify(data.itinerary)); } catch(e){}
        try { localStorage.setItem('trip_plan', JSON.stringify(plan)); } catch(e){}
        navigate('#/itinerary');
      } else {
        setError('No itinerary returned from server');
      }
    } catch (e) {
      console.error(e);
      setError('Failed to generate itinerary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-r from-indigo-50 to-indigo-100 py-12">
      <div className="w-full max-w-4xl bg-white rounded-xl p-8 shadow-lg">
        <h3 className="text-2xl font-semibold text-center">Plan Your Perfect Trip</h3>
        <p className="text-center text-sm text-gray-500 mt-2">Tell us your preferences and let AI create your dream itinerary</p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1">
            <label className="text-sm text-gray-600">Destination</label>
            <input 
              value={destination} 
              onChange={e => setDestination(e.target.value)} 
              placeholder="Where do you want to go?" 
              className="mt-2 w-full border rounded-lg p-3 text-sm" 
            />

            <label className="text-sm text-gray-600 mt-4 block">Budget Range</label>
            <input 
              type="range" 
              min="1000" 
              max="100000" 
              step="1000" 
              value={budget} 
              onChange={e => setBudget(Number(e.target.value))} 
              className="w-full mt-2" 
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>₹1,000</span>
              <span>₹{budget.toLocaleString()}</span>
              <span>₹1,00,000</span>
            </div>

            <label className="text-sm text-gray-600 mt-4 block">Number of Days</label>
            <div className="mt-2 flex items-center gap-4">
              <button onClick={() => setDays(d => Math.max(1, d-1))} className="px-3 py-1 border rounded">-</button>
              <div className="text-lg font-semibold">{days}</div>
              <button onClick={() => setDays(d => d+1)} className="px-3 py-1 border rounded">+</button>
            </div>
          </div>

          <div className="col-span-1">
            <label className="text-sm text-gray-600">Travel Type</label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {['Adventure','Relax','Cultural','Romantic'].map(t => (
                <button 
                  key={t} 
                  onClick={() => setTravelType(t)} 
                  className={`p-4 rounded-lg border ${travelType===t ? 'border-blue-500 ring-1 ring-blue-200' : ''}`}
                >
                  <div className="text-sm font-medium">{t}</div>
                </button>
              ))}
            </div>

            <label className="text-sm text-gray-600 mt-4 block">Travelers</label>
            <select className="mt-2 w-full border rounded p-2 text-sm">
              <option>Just me</option>
              <option>Couple</option>
              <option>Family</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          <div>
            <button 
              onClick={handleGeneratePlan}
              className="bg-gradient-to-r from-orange-400 to-red-400 text-white px-6 py-3 rounded-full"
            >
              {loading ? 'Generating...' : 'Generate Trip Plan'}
            </button>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </div>
      </div>
    </main>
  );
}