import React from 'react';

function NavWeatherDisplay({ destination }) {
  const [loading, setLoading] = React.useState(false)
  const [weather, setWeather] = React.useState(null)
  const [placeLabel, setPlaceLabel] = React.useState(destination)

  // Small helper to pick an icon SVG by weathercode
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
  const hue = (() => {
    if (!placeLabel) return 200
    let h = 0
    for (let i = 0; i < placeLabel.length; i++) h = (h << 5) - h + placeLabel.charCodeAt(i)
    return Math.abs(h) % 360
  })()
  
  // use sky-blue themed colors per user request
  const iconColor = '#0EA5FF' // sky-500
  const nameColor = '#075985' // sky-800 (darker)
  const dataColor = '#0EA5FF' // sky-500 (lighter)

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

export function Nav({ user, onLogout, navigate, route }) {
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

  // Get weather display data from localStorage
  const getWeatherData = () => {
    if (route === '#/itinerary' && typeof window !== 'undefined') {
      try {
        const rawPlan = localStorage.getItem('trip_plan')
        const plan = rawPlan ? JSON.parse(rawPlan) : null
        const dest = plan && plan.destination ? plan.destination : null
        return dest ? <NavWeatherDisplay destination={dest} /> : null
      } catch (e) { return null }
    }
    return null
  }

  return (
    <header className="py-4 px-8 flex items-center justify-between sticky top-0 bg-white z-20">
      <div className="flex items-center gap-3">
        <div className="text-blue-600 font-bold text-xl">TripCraft</div>
        <div className="text-sm text-gray-500">Plan your journey in one click!</div>
        {getWeatherData()}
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

export function Hero({ onStart }) {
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