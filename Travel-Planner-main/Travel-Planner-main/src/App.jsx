import React from 'react';
import { TrendingDestinations, TravelYourWay, TestimonialsAndFAQ } from './components/HomePage';
import { Login, Register } from './components/Auth';
import { Nav, Hero } from './components/Navigation';
import BudgetPage from './components/BudgetPage';
import ItineraryPage from './components/ItineraryPage';
import PlanPage from './components/PlanPage';
import DemoPage from './components/DemoPage';
import TransportModal from './components/TransportModal';
function NavWeatherDisplay({ destination }) {
  const [loading, setLoading] = React.useState(false)
  const [weather, setWeather] = React.useState(null)
  const [placeLabel, setPlaceLabel] = React.useState(destination)

  // derive a unique hue for a given string so each location looks slightly different
  const stringToHue = (s) => {
    if (!s) return 200
    let h = 0
    for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i)
    return Math.abs(h) % 360
  }

  // small helper to pick an icon SVG by weathercode
  // use a familiar cloud+sun icon for clear/partly, raindrop for rain, snow for snow, fog lines for fog
  const WeatherIcon = ({ code, size = 18 }) => {
    const CloudSun = (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 15a4 4 0 014-4h1a6 6 0 0111 1" />
        </g>
        <g fill="currentColor">
          <circle cx="8.5" cy="7" r="2" />
        </g>
      </svg>
    )

    const Rain = (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 10a5 5 0 0110 0" />
        </g>
        <g fill="currentColor">
          <path d="M9 16c.5 0 .7-.6.4-1l-.6-1" />
          <path d="M13 16c.5 0 .7-.6.4-1l-.6-1" />
        </g>
      </svg>
    )

    const Snow = (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20" />
        </g>
      </svg>
    )

    const Fog = (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 12h18"/><path d="M3 16h18"/></g>
      </svg>
    )

    if (!code && code !== 0) return CloudSun
    if (code === 0 || code === 1 || code === 2) return CloudSun
    if (code >= 51 && code <= 67) return Rain
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return Snow
    if (code === 45 || code === 48) return Fog
    return CloudSun
  }

  React.useEffect(() => {
    if (!destination) return
    let mounted = true
    const fetchWeather = async () => {
      setLoading(true)
      try {
        // geocode using Nominatim (no API key)
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destination)}&limit=1`)
        const geoJson = await geoRes.json()
        if (!mounted) return
        if (!Array.isArray(geoJson) || geoJson.length === 0) {
          setWeather({ err: 'Location not found' })
          setLoading(false)
          return
        }
        const g = geoJson[0]
        setPlaceLabel(g.display_name || destination)

        const lat = Number(g.lat)
        const lon = Number(g.lon)
        // fetch current weather from Open-Meteo (no API key)
        const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`)
        const wJson = await wRes.json()
        if (!mounted) return
        if (wJson && wJson.current_weather) {
          setWeather(wJson.current_weather)
        } else {
          setWeather({ err: 'No weather data' })
        }
      } catch (e) {
        if (!mounted) return
        setWeather({ err: 'Failed to fetch' })
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchWeather()
    // refresh every 10 minutes while component mounted
    const interval = setInterval(fetchWeather, 10 * 60 * 1000)
    return () => { mounted = false; clearInterval(interval) }
  }, [destination])

  const weatherText = (w) => {
    if (!w) return ''
    if (w.err) return w.err
    const temp = typeof w.temperature !== 'undefined' ? `${Math.round(w.temperature)}°C` : ''
    const code = w.weathercode
    const codeMap = {
      0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
      45: 'Fog', 48: 'Depositing rime fog',
      51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle',
      61: 'Rain', 63: 'Rain', 65: 'Rain',
      71: 'Snow', 73: 'Snow', 75: 'Snow',
      95: 'Thunderstorm'
    }
    const desc = codeMap[code] || ''
    return `${temp}${desc ? ' • ' + desc : ''}`
  }

  // compute colors and background based on place + weather
  const hue = stringToHue(placeLabel || destination)
  let nameColor = `hsl(${hue}, 75%, 25%)`
  let dataColor = `hsl(${hue}, 65%, 45%)`

  // use sky-blue themed colors per user request
  const iconColor = '#0EA5FF' // sky-500
  nameColor = '#075985' // sky-800 (darker)
  dataColor = '#0EA5FF' // sky-500 (lighter)

  // choose a subtle background gradient based on weather (fallback)
  const bgForCode = (code) => {
    if (!code && !weather) return ['rgba(255,255,255,0.6)', 'rgba(255,255,255,0.35)']
    if (code === 0) return ['rgba(59,130,246,0.18)', 'rgba(96,165,250,0.08)'] // clear - sky blue
    if (code >= 51 && code <= 65) return ['rgba(30,64,175,0.14)', 'rgba(99,102,241,0.06)'] // rain
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return ['rgba(14,165,233,0.12)', 'rgba(219,234,254,0.06)'] // snow/cold
    if (code === 45 || code === 48) return ['rgba(107,114,128,0.12)', 'rgba(229,231,235,0.06)'] // fog
    if (code >= 95) return ['rgba(99,102,241,0.14)', 'rgba(124,58,237,0.06)'] // thunder
    return ['rgba(147,197,253,0.12)', 'rgba(236,253,245,0.04)']
  }

  const [bg1, bg2] = bgForCode(weather && weather.weathercode)

  return (
    <div className="ml-4 flex items-center gap-2 text-sm">
      <div className="flex items-center gap-3 rounded-md px-3 py-2 shadow-sm" style={{ background: `linear-gradient(90deg, ${bg1}, ${bg2})`, backdropFilter: 'blur(6px)' }}>
        <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(180deg, ${nameColor}, ${dataColor})`, boxShadow: 'inset 0 0 12px rgba(0,0,0,0.08)' }} aria-hidden>
          <div style={{ width: 22, height: 22, color: iconColor }}>
            <WeatherIcon code={weather && weather.weathercode} />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="text-sm font-semibold truncate" style={{ color: nameColor, maxWidth: 220 }}>{placeLabel}</div>
          <div className="text-sm truncate" style={{ color: dataColor, maxWidth: 220, fontWeight: 600 }}>{loading ? 'Loading weather...' : weather ? weatherText(weather) : 'No weather'}</div>
        </div>
      </div>
    </div>
  )
}

function Nav({ user, onLogout, navigate, route }) {
  const scrollToSection = (id) => {
    // navigate to home route first so sections are present
    if (window.location.hash !== '#/') window.location.hash = '#/'
    // small delay to allow route change to settle
    setTimeout(() => {
      const el = document.getElementById(id)
      if (el) {
        // account for sticky header height
        const header = document.querySelector('header')
        const headerHeight = header ? header.getBoundingClientRect().height : 0
        const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 12 // small gap
        window.scrollTo({ top, behavior: 'smooth' })
      }
    }, 100)
  }

  return (
    <header className="py-4 px-8 flex items-center justify-between sticky top-0 bg-white z-20">
      <div className="flex items-center gap-3">
        <div className="text-blue-600 font-bold text-xl">TripCraft</div>
        <div className="text-sm text-gray-500">Plan your journey in one click!</div>
        {/* show chosen location + live weather on itinerary page to the right of brand */}
        {route === '#/itinerary' && typeof window !== 'undefined' && (() => {
          try {
            const rawPlan = localStorage.getItem('trip_plan')
            const plan = rawPlan ? JSON.parse(rawPlan) : null
            const dest = plan && plan.destination ? plan.destination : null
            return dest ? <NavWeatherDisplay destination={dest} /> : null
          } catch (e) { return null }
        })()}
      </div>
      <nav className="flex items-center gap-6">
        <a onClick={(e)=>{e.preventDefault(); scrollToSection('home')}} className="cursor-pointer text-gray-600 hover:text-gray-800" href="#/">Home</a>
        <a onClick={(e)=>{e.preventDefault(); scrollToSection('destinations')}} className="cursor-pointer text-gray-600 hover:text-gray-800" href="#/">Destinations</a>
        <a onClick={(e)=>{e.preventDefault(); scrollToSection('about')}} className="cursor-pointer text-gray-600 hover:text-gray-800" href="#/">About</a>
        {user ? (
          <div className="flex items-center gap-3 bg-indigo-50 px-3 py-1 rounded-full">
            <div className="text-sm text-indigo-800 font-medium">{user.name || user.email}</div>
            <button onClick={() => onLogout && onLogout()} className="bg-red-100 text-red-600 px-3 py-1 rounded">Sign Out</button>
          </div>
        ) : (
          <button onClick={() => navigate('#/login')} className="bg-blue-600 text-white px-4 py-1 rounded-full">Sign In</button>
        )}
      </nav>
    </header>
  )
}

function Hero({ onStart }) {
  return (
    <section id="home" className="h-full flex items-center justify-center bg-gradient-to-r from-blue-100 via-purple-200 to-purple-300">
      <div className="w-full max-w-5xl mx-auto px-6 py-12 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-100 mx-auto mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10l1.553 1.553A2 2 0 006 13.237V20a1 1 0 001 1h3a1 1 0 001-1v-4h2v4a1 1 0 001 1h3a1 1 0 001-1v-6.763a2 2 0 00-1.447-1.684L21 10M7 10V5a3 3 0 016 0v5" />
          </svg>
        </div>

        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">Discover Your Next</h1>
        <h2 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-400 mt-2">Adventure</h2>

        <p className="mt-6 text-gray-600 max-w-2xl mx-auto">From exotic beaches to mountain peaks, cultural treasures to urban wonders - let AI craft your perfect journey tailored to your dreams and budget.</p>

        <div className="mt-8 flex items-center justify-center gap-4">
          <button onClick={() => onStart && onStart('#/plan')} className="bg-orange-400 hover:bg-orange-500 text-white px-6 py-3 rounded-full shadow">Start Planning Now</button>
          <button onClick={() => window.open('https://www.youtube.com/watch?v=9oZVMcF55tQ', '_blank')} className="border border-gray-300 text-gray-700 px-5 py-2 rounded-full">Watch Demo</button>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const [route, setRoute] = React.useState(() => window.location.hash || '#/')
  const [user, setUser] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('auth_user')) } catch(e){ return null }
  })
  const [toast, setToast] = React.useState(null)
  const [toastTop, setToastTop] = React.useState(64)
  const [progressWidth, setProgressWidth] = React.useState('100%')
  const toastTimerRef = React.useRef(null)
  const progressTimerRef = React.useRef(null)

  const showNotification = (msg) => {
    // clear any existing timers
    if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); toastTimerRef.current = null }
    if (progressTimerRef.current) { clearTimeout(progressTimerRef.current); progressTimerRef.current = null }

    // compute header height to avoid overlap
    try {
      const header = document.querySelector('header')
      // place toast immediately below header (no extra gap)
      const top = header ? Math.round(header.getBoundingClientRect().height) : 0
      setToastTop(top)

      // while toast is visible, update position on window resize
      const onResize = () => {
        try { const h = document.querySelector('header'); setToastTop(h ? Math.round(h.getBoundingClientRect().height) : 0) } catch(e){}
      }
      window.addEventListener('resize', onResize)
      // cleanup after toast disappears
      progressTimerRef.current = setTimeout(() => window.removeEventListener('resize', onResize), 3100)
    } catch (e) {
      setToastTop(0)
    }

    setToast(msg)
    // reset progress bar then animate it to 0% over 3s
    setProgressWidth('100%')
    // trigger the transition on next frame
    requestAnimationFrame(() => {
      // slight delay to ensure layout
      progressTimerRef.current = setTimeout(() => setProgressWidth('0%'), 20)
    })

    // auto-dismiss after 3s
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
      setProgressWidth('100%')
      toastTimerRef.current = null
    }, 3000)
  }

  React.useEffect(() => {
    const onHash = () => setRoute(window.location.hash || '#/')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = (hash) => {
    // update both location and local state so navigation is immediate
    if (window.location.hash !== hash) window.location.hash = hash
    setRoute(hash)
  }

  const login = (userObj) => {
    setUser(userObj)
    try{ localStorage.setItem('auth_user', JSON.stringify(userObj)) }catch(e){}
  }

  const logout = () => {
    setUser(null)
    try{ localStorage.removeItem('auth_user') }catch(e){}
    navigate('#/')
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
  {route !== '#/plan' && route !== '#/budget' && <Nav user={user} onLogout={logout} navigate={navigate} route={route} />}
      <main className="flex-1">
      {route === '#/plan' ? (user ? <PlanPage navigate={navigate} /> : <Login onLogin={login} navigate={navigate} showNotification={showNotification} />) : route === '#/login' ? <Login onLogin={login} navigate={navigate} showNotification={showNotification} /> : route === '#/register' ? <Register onRegister={login} navigate={navigate} /> : route === '#/budget' ? <BudgetPage /> : route === '#/itinerary' ? <ItineraryPage /> : route === '#/demo' ? <DemoPage /> : (
          <>
            <Hero onStart={(h) => user ? navigate('#/plan') : navigate('#/login')} />
            <TrendingDestinations />
            <TravelYourWay />
            <TestimonialsAndFAQ />
          </>
        )}
      </main>

      {/* Toast notification shown on home page only */}
      {route === '#/' && toast && (
        <div className="fixed right-6 z-50" style={{ top: toastTop }}>
          <div className="bg-green-600 text-white px-4 py-2 rounded shadow-lg relative overflow-hidden">
            <div>{toast}</div>
            {/* shrinking progress bar at the bottom, shrink right->left using transformOrigin */}
            <div className="absolute left-0 bottom-0 h-1 bg-white/60" style={{ width: progressWidth, transformOrigin: 'right' , transition: 'width 3s linear' }} />
          </div>
        </div>
      )}
    </div>
  )
}

// very small local user store (localStorage-backed) for demo purposes
function fakeUserStore(){
  const get = () => { try{ return JSON.parse(localStorage.getItem('auth_users')||'[]') }catch(e){return []} }
  const save = (arr) => { try{ localStorage.setItem('auth_users', JSON.stringify(arr)) }catch(e){} }
  return {
    find: (email) => get().find(u=>u.email===email),
    add: (u) => { const arr=get(); arr.push(u); save(arr); return u }
  }
}

function Login({ onLogin, navigate, showNotification }){
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [err, setErr] = React.useState('')
  const store = React.useMemo(()=>fakeUserStore(), [])

  const submit = () => {
    setErr('')
    const u = store.find(email)
    if (!u || u.password !== password) { setErr('Invalid credentials'); return }
    const safe = { name: u.name, email: u.email }
    onLogin && onLogin(safe)
    // call optional notification handler passed from App
    if (typeof showNotification === 'function') {
      try { showNotification('Login successful') } catch(e){}
    }
    if (navigate) navigate('#/')
    else window.location.hash = '#/'
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-r from-indigo-50 to-indigo-100 py-12">
      <div className="w-full max-w-md bg-white rounded-xl p-8 shadow-lg">
        <h3 className="text-2xl font-semibold text-center">Sign In</h3>
        <div className="mt-6">
          <label className="text-sm text-gray-600">Email</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full border rounded-lg p-3 text-sm" />
          <label className="text-sm text-gray-600 mt-4 block">Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full border rounded-lg p-3 text-sm" />
        </div>
        <div className="mt-6">
          <button onClick={submit} className="w-full bg-blue-600 text-white px-4 py-2 rounded">Sign In</button>
        </div>
        {err && <div className="text-red-600 mt-3">{err}</div>}
        <div className="text-sm text-center mt-4">Don't have an account? <button onClick={()=>navigate('#/register')} className="text-blue-600">Register</button></div>
      </div>
    </main>
  )
}

function Register({ onRegister, navigate }){
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [err, setErr] = React.useState('')
  const store = React.useMemo(()=>fakeUserStore(), [])

  const submit = () => {
    setErr('')
    if (!name || !email || !password) { setErr('Please fill all fields'); return }
    if (store.find(email)) { setErr('Email already registered'); return }
    const u = store.add({ name, email, password })
    const safe = { name: u.name, email: u.email }
    onRegister && onRegister(safe)
    if (navigate) navigate('#/')
    else window.location.hash = '#/'
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-r from-indigo-50 to-indigo-100 py-12">
      <div className="w-full max-w-md bg-white rounded-xl p-8 shadow-lg">
        <h3 className="text-2xl font-semibold text-center">Register</h3>
        <div className="mt-6">
          <label className="text-sm text-gray-600">Full name</label>
          <input value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full border rounded-lg p-3 text-sm" />
          <label className="text-sm text-gray-600 mt-4 block">Email</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full border rounded-lg p-3 text-sm" />
          <label className="text-sm text-gray-600 mt-4 block">Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full border rounded-lg p-3 text-sm" />
        </div>
        <div className="mt-6">
          <button onClick={submit} className="w-full bg-green-600 text-white px-4 py-2 rounded">Create account</button>
        </div>
        {err && <div className="text-red-600 mt-3">{err}</div>}
        <div className="text-sm text-center mt-4">Already have an account? <button onClick={()=>navigate('#/login')} className="text-blue-600">Sign in</button></div>
      </div>
    </main>
  )
}

function DemoPage(){
  // embedded YouTube demo page
  return (
    <section className="min-h-screen flex items-center justify-center bg-white py-12">
      <div className="w-full max-w-5xl px-6">
        <button onClick={() => window.location.hash = '#/'} className="text-sm text-blue-600 mb-4">← Back to Home</button>
        <div className="bg-gray-100 rounded-lg overflow-hidden shadow">
          <div className="relative" style={{paddingTop: '56.25%'}}>
            <iframe className="absolute inset-0 w-full h-full" src="https://www.youtube.com/embed/9oZVMcF55tQ" title="Demo video" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
          </div>
        </div>
      </div>
    </section>
  )
}

function TestimonialsAndFAQ(){
  const testimonials = [
    { name: 'Sarah Johnson', sub: 'Honeymoon in Maldives', text: '"TripCraft made our honeymoon absolutely magical! Every detail was perfectly planned, from the overwater villa to the private sunset dinners.', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80&auto=format&fit=crop' },
    { name: 'Mike Chen', sub: 'Adventure in Nepal', text: '"As a solo traveler, TripCraft made the Everest Base Camp trek smooth and unforgettable. Highly recommend.', avatar: 'https://images.unsplash.com/photo-1545996124-1a9d6f3a9f17?w=200&q=80&auto=format&fit=crop' },
    { name: 'Emily Rodriguez', sub: 'Family Trip to Japan', text: '"Planning a family trip with kids seemed overwhelming, but TripCraft created a perfect balance of cultural experiences and kid-friendly activities.', avatar: 'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?w=200&q=80&auto=format&fit=crop' }
  ]

  const faqs = [
    { q: 'How does AI trip planning work?', a: 'Our AI analyzes your preferences, budget, travel dates, and interests to create personalized itineraries.' },
    { q: 'Can I modify the suggested itinerary?', a: 'Yes — you can customize every aspect of your trip after generation.' }
  ]

  return (
    <section id="about" className="py-12 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <h3 className="text-2xl font-semibold text-center">What Travelers Say</h3>
        <p className="text-center text-sm text-gray-500 mt-2">Real stories from our happy customers</p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow">
              <div className="flex items-center gap-4">
                <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full object-cover" onError={(e)=>{
                  try{
                    e.target.onerror = null
                    const initials = t.name.split(' ').map(s=>s[0]).slice(0,2).join('')
                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(t.name)}&background=E6E7EB&color=6B7280&size=128&rounded=true`
                  }catch(err){
                    e.target.style.display='none'
                  }
                }} />
                <div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-xs text-gray-500">{t.sub}</div>
                </div>
              </div>
              <p className="mt-4 text-sm text-gray-600">{t.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <div className="bg-white rounded-xl p-6 shadow flex items-center gap-8">
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">50K+</div>
              <div className="text-sm text-gray-500">Happy Travelers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">4.9</div>
              <div className="text-sm text-gray-500">Average Rating</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">200+</div>
              <div className="text-sm text-gray-500">Destinations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">24/7</div>
              <div className="text-sm text-gray-500">Support</div>
            </div>
          </div>
        </div>

        <div className="mt-12 max-w-3xl mx-auto">
          <h3 className="text-xl font-semibold text-center">Frequently Asked Questions</h3>
          <p className="text-center text-sm text-gray-500 mt-2">Everything you need to know about TripCraft</p>

          <div className="mt-6 space-y-4">
            {faqs.map((f, idx) => (
              <details key={idx} className="bg-gray-50 rounded-lg p-4">
                <summary className="font-medium">{f.q}</summary>
                <div className="mt-2 text-sm text-gray-600">{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function PlanPage({ navigate }) {
  const [days, setDays] = React.useState(5)
  const [budget, setBudget] = React.useState(50000)
  const [destination, setDestination] = React.useState('')
  const [travelType, setTravelType] = React.useState('Romantic')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-r from-indigo-50 to-indigo-100 py-12">
      <div className="w-full max-w-4xl bg-white rounded-xl p-8 shadow-lg">
        <h3 className="text-2xl font-semibold text-center">Plan Your Perfect Trip</h3>
        <p className="text-center text-sm text-gray-500 mt-2">Tell us your preferences and let AI create your dream itinerary</p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1">
            <label className="text-sm text-gray-600">Destination</label>
            <input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Where do you want to go?" className="mt-2 w-full border rounded-lg p-3 text-sm" />

            <label className="text-sm text-gray-600 mt-4 block">Budget Range</label>
            <input type="range" min="1000" max="100000" step="1000" value={budget} onChange={e => setBudget(Number(e.target.value))} className="w-full mt-2" />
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
                <button key={t} onClick={() => setTravelType(t)} className={`p-4 rounded-lg border ${travelType===t? 'border-blue-500 ring-1 ring-blue-200':''}`}>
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
            <button onClick={async () => {
              setError('')
              // validate destination
              if (!destination || destination.trim() === '') {
                setError('Please enter a destination before generating the plan.')
                return
              }
              setLoading(true)
              const plan = { days, budget, destination, travelType }
              try {
                // use local backend when developing
                const API_BASE = (typeof window !== 'undefined' && window.location.hostname === 'localhost') ? 'http://localhost:4000' : ''
                const resp = await fetch(`${API_BASE}/api/suggest`, { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(plan) })
                const data = await resp.json()
                if (data && data.itinerary) {
                  try { localStorage.setItem('trip_itinerary', JSON.stringify(data.itinerary)) } catch(e){}
                  try { localStorage.setItem('trip_plan', JSON.stringify(plan)) } catch(e){}
                  navigate('#/itinerary')
                } else {
                  setError('No itinerary returned from server')
                }
              } catch (e) {
                console.error(e)
                setError('Failed to generate itinerary. Please try again.')
              } finally {
                setLoading(false)
              }
            }} className="bg-gradient-to-r from-orange-400 to-red-400 text-white px-6 py-3 rounded-full">
              {loading ? 'Generating...' : 'Generate Trip Plan'}
            </button>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </div>
      </div>
    </main>
  )
}

function ItineraryPage(){
  // prefer server-generated itinerary stored in localStorage
  const rawIt = typeof window !== 'undefined' ? localStorage.getItem('trip_itinerary') : null
  const rawPlan = typeof window !== 'undefined' ? localStorage.getItem('trip_plan') : null
  let plan = { days:5, budget:50000, destination:'', travelType:'Romantic' }
  try { if (rawPlan) plan = JSON.parse(rawPlan) } catch(e){}
  const { days, travelType, destination } = plan

  let itinerary = null
  try { if (rawIt) itinerary = JSON.parse(rawIt) } catch(e) { itinerary = null }

  // fallback generator when no server itinerary available
  const makeActivity = (type, part, d) => {
    const map = {
      Adventure: ['Outdoor Adventure','Active Excursion','Campfire / Stargazing'],
      Relaxation: ['Spa & Wellness','Beach Lounging','Sunset Dinner'],
      Cultural: ['Historical Tour','Local Market Visit','Cultural Performance'],
      Romantic: ['Leisure Morning','Couples Activity','Private Dinner']
    }
    const arr = map[type] || map.Romantic
    return arr[part === 'morning' ? 0 : part === 'afternoon' ? 1 : 2]
  }

  // choose background image per travel type
  const bgMap = {
    Adventure: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1600&auto=format&fit=crop',
    Romantic: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1600&auto=format&fit=crop',
    Cultural: 'https://images.unsplash.com/photo-1528909514045-2fa4ac7a08ba?q=80&w=1600&auto=format&fit=crop',
    Relaxation: 'https://images.unsplash.com/photo-1507537297725-24a1c029d3ca?q=80&w=1600&auto=format&fit=crop'
  }
  const bgUrl = bgMap[travelType] || bgMap.Relaxation

  // build display array: prefer server itinerary, otherwise build from plan
  let displayDays = []
  if (Array.isArray(itinerary) && itinerary.length > 0) {
    displayDays = itinerary
  } else {
    const daysArr = Array.from({length: Math.max(1, Number(days))}, (_,i)=>i+1)
    displayDays = daysArr.map(d => ({ day: d, items: [
      { time: 'Morning', place: makeActivity(travelType, 'morning', d), desc: '' },
      { time: 'Afternoon', place: makeActivity(travelType, 'afternoon', d), desc: '' },
      { time: 'Evening', place: makeActivity(travelType, 'evening', d), desc: '' },
    ] }))
  }

  // helper to open location in Google Maps using a search query for place + destination
  // (always use a search query to avoid pinning exact latitude/longitude)
  const openInMaps = (item) => {
    try {
      if (!item) return
      const query = `${item.place || ''}${destination ? `, ${destination}` : ''}`
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (e) {
      console.error('Failed to open maps', e)
    }
  }

  return (
    <section className="relative overflow-hidden bg-gray-50">
      {/* full-width themed background placed at top of section (clipped by overflow-hidden) */}
      <div className="absolute left-0 top-0 w-full h-40 sm:h-48 md:h-56 lg:h-64" style={{backgroundImage: `url(${bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center'}} aria-hidden="true"></div>
      <div className="absolute left-0 top-0 w-full h-40 sm:h-48 md:h-56 lg:h-64" style={{background: 'linear-gradient(180deg, rgba(255,255,255,0.85), rgba(255,255,255,0.6))'}} aria-hidden="true"></div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-purple-100 text-purple-700 mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 7V3h8v4h3v14H5V7h3zm2-2h4V5h-4V5z"/></svg>
          </div>
          <h3 className="text-2xl font-semibold mt-4">Your {days}-Day {travelType} Itinerary</h3>
          <p className="text-sm text-gray-500 mt-2">Perfectly crafted schedule for your dream getaway{destination? ` — ${destination}`: ''}</p>
        </div>

        {/* Budget and Transport buttons aligned to the right edge of the content card */}
        <div className="flex justify-end gap-4 -mt-2">
          <button onClick={() => window.open('https://www.rapido.bike/Home', '_blank')} className="bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 rounded-full shadow">Transport</button>
          <button onClick={() => window.location.hash = '#/budget'} className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-4 py-2 rounded-full shadow">Budget plan</button>
        </div>

        <div className="mt-8 space-y-6">
          {displayDays.map((dObj) => (
            <div key={dObj.day} className="bg-white rounded-xl p-6 shadow-md">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center font-semibold text-white" style={{background: dObj.day%3===1? '#7c3aed' : dObj.day%3===2? '#06b6d4' : '#f973a7'}}>{dObj.day}</div>
                </div>
                <div className="flex-1">
                  <div className="font-semibold">Day {dObj.day}: {dObj.day===1? 'Arrival & Welcome' : dObj.day===2? 'Adventure & Romance' : 'Cultural Immersion'}</div>
                  <div className="text-sm text-gray-500">{dObj.day===1? 'Settle in and explore your surroundings' : dObj.day===2? 'Water activities and intimate experiences' : 'Discover local traditions and hidden gems'}</div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {dObj.items.map((it, idx) => {
                      // Get time-specific images based on activity type and time of day
                      const getImage = (time, activity, day, type) => {
                        // Images organized by travel type, day number, and time of day
                        const imageMap = {
                          Adventure: {
                            1: {
                              morning: 'https://images.unsplash.com/photo-1464746133101-a2c3f88e0dd9?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1542224566-6e85f2e6772f?w=500&q=80&fit=crop'
                            },
                            2: {
                              morning: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1527631746610-bca00a040d60?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500&q=80&fit=crop'
                            },
                            3: {
                              morning: 'https://images.unsplash.com/photo-1602088113235-229c19758e9f?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?w=500&q=80&fit=crop'
                            }
                          },
                          Cultural: {
                            1: {
                              morning: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1514533212735-5df27d970db9?w=500&q=80&fit=crop'
                            },
                            2: {
                              morning: 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1533387520709-752d83de3630?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1546971587-02375cbbdade?w=500&q=80&fit=crop'
                            },
                            3: {
                              morning: 'https://images.unsplash.com/photo-1609138303474-c1306a238221?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1590112661206-6c2a0ec82b75?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1560179406-1c6c60e0dc76?w=500&q=80&fit=crop'
                            }
                          },
                          Romantic: {
                            1: {
                              morning: 'https://images.unsplash.com/photo-1515238152791-8216bfdf89a7?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1514912695840-c57ccb5e65cf?w=500&q=80&fit=crop'
                            },
                            2: {
                              morning: 'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1537521510187-a192e3356522?w=500&q=80&fit=crop'
                            },
                            3: {
                              morning: 'https://images.unsplash.com/photo-1504567961542-e24d9439a724?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1523906921802-b5d2d899e93b?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1520283818086-3f6dffb019c0?w=500&q=80&fit=crop'
                            }
                          },
                          Relaxation: {
                            1: {
                              morning: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=500&q=80&fit=crop'
                            },
                            2: {
                              morning: 'https://images.unsplash.com/photo-1506477331477-33d5d8b3dc85?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1534587568815-11837692b554?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?w=500&q=80&fit=crop'
                            },
                            3: {
                              morning: 'https://images.unsplash.com/photo-1476673160081-cf065607f449?w=500&q=80&fit=crop',
                              afternoon: 'https://images.unsplash.com/photo-1527593942234-89c2b709268a?w=500&q=80&fit=crop',
                              evening: 'https://images.unsplash.com/photo-1498550744921-75f79806b8a7?w=500&q=80&fit=crop'
                            }
                          }
                        };

                        // Default images for days beyond 3
                        const defaultImages = {
                          morning: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=500&q=80&fit=crop',
                          afternoon: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=500&q=80&fit=crop',
                          evening: 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?w=500&q=80&fit=crop'
                        };

                        // Get the correct travel type category
                        const category = type || 'Relaxation';
                        const dayImages = imageMap[category]?.[day > 3 ? (day % 3 || 3) : day];
                        const timeOfDay = time.toLowerCase();
                        
                        return dayImages?.[timeOfDay] || defaultImages[timeOfDay] || defaultImages.morning;
                        const timeImages = imageMap[time.toLowerCase()] || imageMap.morning;
                        return timeImages[activity] || timeImages.default;
                      };

                      const timeOfDay = idx === 0 ? 'morning' : idx === 1 ? 'afternoon' : 'evening';
                      // Get the travel type from the parent scope
                      const currentTravelType = plan?.travelType || 'Relaxation';
                      const activityImage = getImage(timeOfDay, it.place, dObj.day, currentTravelType);

                      return (
                        <div
                          key={idx}
                          className="rounded-md overflow-hidden cursor-pointer hover:shadow-md"
                          role="button"
                          tabIndex={0}
                          onClick={() => openInMaps(it)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInMaps(it) } }}
                        >
                          <div className="relative h-32 bg-gray-100">
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                            <img 
                              src={activityImage}
                              alt={`${timeOfDay} activity`}
                              className="w-full h-full object-cover relative z-10"
                              loading="lazy"
                              onError={(e) => {
                                e.target.src = 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?w=500&q=80&fit=crop';
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black opacity-60"></div>
                          </div>
                          <div className="p-4" style={{background: idx===0? '#eef2ff' : idx===1? '#ecfdf5' : '#f5f3ff'}}>
                            <div className="text-xs font-semibold" style={{color: idx===0? '#3730a3' : idx===1? '#047857' : '#6d28d9'}}>{idx===0? `Morning (${dObj.day===1? '9:00 AM' : '8:00 AM'})` : idx===1? 'Afternoon (2:00 PM)' : 'Evening (7:00 PM)'}</div>
                            <div className="font-medium mt-2">{it.place}</div>
                            <div className="text-sm text-gray-500 mt-1">{it.desc || `${it.place} experience.`}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-center">
            <button onClick={() => window.location.hash = '#/plan'} className="px-4 py-2 rounded-full border">View Complete {days}-Day Schedule</button>
          </div>
        </div>
      </div>
    </section>
  )
}

function TrendingDestinations(){
  const cards = [
    {title: 'Bali, Indonesia', price: 'From ₹35,000', meta: '4.8 (2.4k reviews)', img: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=1200&q=80&auto=format&fit=crop'},
    {title: 'Dubai, UAE', price: 'From ₹55,000', meta: '4.9 (3.1k reviews)', img: 'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?w=1200&q=80&auto=format&fit=crop'},
  {title: 'Thailand', price: 'From ₹28,000', meta: '4.7 (1.8k reviews)', img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80&auto=format&fit=crop'},
    {title: 'Switzerland', price: 'From ₹85,000', meta: '4.9 (1.5k reviews)', img: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&q=80&auto=format&fit=crop'},
  ]

  return (
    <section id="destinations" className="py-12 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <h3 className="text-2xl font-semibold text-center">Trending Destinations</h3>
        <p className="text-center text-sm text-gray-500 mt-2">Discover what's hot in travel right now</p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {cards.map((c, i) => (
            <div key={i} className="relative rounded-xl overflow-hidden h-56 shadow-md bg-gray-100">
              <img src={c.img} alt={c.title} className="w-full h-full object-cover" onError={(e)=>{e.target.src='https://images.unsplash.com/photo-1508264165352-c1e1f9b3b29f?w=1200&q=80&auto=format&fit=crop'}} />
              <div className="absolute inset-0 bg-black/30"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <div className="text-lg font-bold">{c.title}</div>
                <div className="text-sm">{c.price}</div>
                <div className="text-xs mt-1">⭐ {c.meta}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TravelYourWay(){
  const items = [
    {title:'Adventure', desc: 'Thrilling activities, mountain treks, water sports, and extreme adventures for adrenaline junkies.', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" fill="#fff"/></svg>
    )},
    {title:'Relaxation', desc: 'Peaceful retreats, spa treatments, beach lounging, and wellness experiences for ultimate rejuvenation.', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C9 5 4 7 4 11c0 4 4 7 8 11 4-4 8-7 8-11 0-4-5-6-8-9z" fill="#fff"/></svg>
    )},
    {title:'Cultural', desc: 'Historical sites, museums, local traditions, art galleries, and immersive cultural experiences.', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 11h18v2H3v-2zm2 7h14v2H5v-2zM12 2L3 7h18L12 2z" fill="#fff"/></svg>
    )},
    {title:'Romantic', desc: 'Intimate dinners, sunset cruises, couple activities, and dreamy destinations perfect for love.', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 21s-6-4.35-8-7.5C1.5 10.5 4 6 8 6c2 0 3.5 1.5 4 3.5C13.5 7.5 15 6 17 6c4 0 6.5 4.5 4 7.5C18 16.65 12 21 12 21z" fill="#fff"/></svg>
    )},
  ]

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-6xl mx-auto px-6">
        <h3 className="text-2xl font-semibold text-center">Travel Your Way</h3>
        <p className="text-center text-sm text-gray-500 mt-2">Choose the perfect travel style that matches your mood</p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {items.map((it, idx) => (
            <div key={idx} className="bg-white rounded-xl p-6 shadow">
              <div className="w-12 h-12 rounded-full mb-4 flex items-center justify-center" style={{background: 'linear-gradient(135deg,#a78bfa,#60a5fa)'}}>
                {it.icon}
              </div>
              <div className="font-semibold">{it.title}</div>
              <p className="text-sm text-gray-500 mt-2">{it.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function BudgetPage(){
  // Get the travel plan from localStorage
  const rawPlan = typeof window !== 'undefined' ? localStorage.getItem('trip_plan') : null
  let plan = { budget: 50000, days: 5, travelType: 'Relaxation', destination: '' }
  try { if (rawPlan) plan = JSON.parse(rawPlan) } catch(e){}
  
  // Calculate budget distribution based on travel type and total budget
  const getBudgetBreakdown = (totalBudget, type, days) => {
    const typeMultipliers = {
      Adventure: {
        Flights: 0.25,
        Accommodation: 0.20,
        Meals: 0.15,
        Transportation: 0.15,
        Activities: 0.25
      },
      Cultural: {
        Flights: 0.30,
        Accommodation: 0.25,
        Meals: 0.20,
        Transportation: 0.15,
        Activities: 0.10
      },
      Romantic: {
        Flights: 0.25,
        Accommodation: 0.35,
        Meals: 0.20,
        Transportation: 0.10,
        Activities: 0.10
      },
      Relaxation: {
        Flights: 0.30,
        Accommodation: 0.40,
        Meals: 0.15,
        Transportation: 0.05,
        Activities: 0.10
      }
    };

    const multipliers = typeMultipliers[type] || typeMultipliers.Relaxation;
    return [
      {label: 'Flights', amount: Math.round(totalBudget * multipliers.Flights), color: 'text-blue-600', icon: '✈️'},
      {label: 'Accommodation', amount: Math.round(totalBudget * multipliers.Accommodation), color: 'text-green-600', icon: '🛌'},
      {label: 'Meals', amount: Math.round(totalBudget * multipliers.Meals), color: 'text-orange-500', icon: '🍽️'},
      {label: 'Transportation', amount: Math.round(totalBudget * multipliers.Transportation), color: 'text-purple-500', icon: '🚗'},
      {label: 'Activities', amount: Math.round(totalBudget * multipliers.Activities), color: 'text-red-500', icon: '🎟️'},
    ];
  };

  const breakdown = getBudgetBreakdown(plan.budget, plan.travelType, plan.days);
  const total = breakdown.reduce((s,b)=>s+b.amount,0);
  
  // Calculate per-day costs
  const perDay = Math.round(total / plan.days);

  return (
    <main className="min-h-screen flex items-center justify-start bg-gradient-to-r from-indigo-50 to-indigo-100 py-12">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-green-100 text-green-700 mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M11 2h2v2h-2V2zm-7 9h2v2H4v-2zm14 0h2v2h-2v-2zM7 4h10v2H7V4zM4 20h16v2H4v-2zM9 8h6v2H9V8z"/></svg>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-4">Smart Budget Planning</h2>
          <p className="text-gray-500 mt-2">Get transparent pricing and budget breakdowns</p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-gray-50 rounded-xl p-6 shadow">
            <h4 className="font-semibold text-lg mb-4">Your Trip Budget Breakdown</h4>
            <div className="space-y-3">
              {breakdown.map((b,i)=> (
                <div key={i} className="flex items-center justify-between bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="text-xl">{b.icon}</div>
                    <div>
                      <div className="text-sm font-medium">{b.label}</div>
                    </div>
                  </div>
                  <div className="font-semibold">₹{b.amount.toLocaleString()}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t pt-4 space-y-4">
              <div className="flex items-center justify-between bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg p-4">
                <div>
                  <div className="font-semibold">Total Budget</div>
                  <div className="text-sm opacity-75">For {plan.days} days in {plan.destination || 'your destination'}</div>
                </div>
                <div className="text-lg font-bold">₹{total.toLocaleString()}</div>
              </div>
              <div className="flex items-center justify-between bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-lg p-4">
                <div>
                  <div className="font-semibold">Per Day Cost</div>
                  <div className="text-sm opacity-75">Average daily expenses</div>
                </div>
                <div className="text-lg font-bold">₹{perDay.toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-lg">Budget-Friendly Tips</h4>
            <div className="mt-4 space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-300">
                <div className="font-semibold">Book in Advance</div>
                <div className="text-sm text-gray-600">Save up to 40% (₹{Math.round(total * 0.4).toLocaleString()}) on flights and hotels by booking 2-3 months ahead.</div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-300">
                <div className="font-semibold">Travel Off-Season</div>
                <div className="text-sm text-gray-600">Save up to 30% (₹{Math.round(total * 0.3).toLocaleString()}) by choosing shoulder seasons with fewer crowds.</div>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg border-l-4 border-purple-300">
                <div className="font-semibold">Package Deals</div>
                <div className="text-sm text-gray-600">Save up to 25% (₹{Math.round(total * 0.25).toLocaleString()}) by bundling flights + hotels together.</div>
              </div>

              <div className="p-4 bg-orange-50 rounded-lg border-l-4 border-orange-300">
                <div className="font-semibold">Local Experiences</div>
                <div className="text-sm text-gray-600">Save up to 20% (₹{Math.round(total * 0.2).toLocaleString()}) by mixing premium experiences with local activities.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
