const express = require('express')
const cors = require('cors')
const bodyParser = require('body-parser')

// use global fetch when available (Node 18+), otherwise try node-fetch
let fetchImpl = global.fetch
try {
  if (!fetchImpl) fetchImpl = require('node-fetch')
} catch (e) {
  // node-fetch may not be installed; we'll surface errors if fetch is needed and missing
}

const fetch = fetchImpl

const app = express()
app.use(cors())
app.use(bodyParser.json())

const PORT = process.env.PORT || 4000

// Geocode using Nominatim (OpenStreetMap)
async function geocodeDestination(dest) {
  if (!fetch) return null
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(dest)}&limit=1&addressdetails=0`
  const r = await fetch(url, { headers: { 'User-Agent': 'travel-planner-demo/1.0' } })
  if (!r.ok) return null
  const arr = await r.json()
  if (!arr || arr.length === 0) return null
  return { lat: parseFloat(arr[0].lat), lon: parseFloat(arr[0].lon) }
}

// Query Overpass for POIs near a point
async function queryOverpassPOIs(lat, lon, radius = 20000, limit = 60) {
  if (!fetch) return []
  // Overpass QL - get nodes and ways for common tourism/historic/amenity/leisure tags
  const query = `[
out:json][timeout:25];(
  node(around:${radius},${lat},${lon})[tourism];
  way(around:${radius},${lat},${lon})[tourism];
  node(around:${radius},${lat},${lon})[historic];
  way(around:${radius},${lat},${lon})[historic];
  node(around:${radius},${lat},${lon})[leisure];
  way(around:${radius},${lat},${lon})[leisure];
  node(around:${radius},${lat},${lon})[amenity=restaurant];
  node(around:${radius},${lat},${lon})[amenity=cafe];
);
out center ${limit};`

  const url = 'https://overpass-api.de/api/interpreter'
  const r = await fetch(url, { method: 'POST', body: query, headers: { 'Content-Type': 'text/plain', 'User-Agent': 'travel-planner-demo/1.0' } })
  if (!r.ok) return []
  const data = await r.json()
  if (!data || !Array.isArray(data.elements)) return []

  const items = data.elements.map(el => {
    const name = el.tags && (el.tags.name || el.tags['name:en'])
    const latc = el.lat || (el.center && el.center.lat)
    const lonc = el.lon || (el.center && el.center.lon)
    const category = el.tags && (el.tags.tourism || el.tags.historic || el.tags.leisure || el.tags.amenity)
    return { name, lat: latc, lon: lonc, category, raw: el }
  }).filter(x => x.name)

  // dedupe by name
  const seen = new Set()
  const unique = []
  for (const it of items) {
    const key = it.name.trim().toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(it)
    }
    if (unique.length >= limit) break
  }
  return unique
}

// Map travelType to extra Overpass tag filters
function travelTypeFilters(travelType) {
  const t = (travelType || '').toLowerCase()
  if (t.includes('advent')) return ['[tourism=attraction]', '[leisure=park]', '[sport]']
  if (t.includes('romant')) return ['[tourism=viewpoint]', '[natural=beach]', '[tourism=attraction]']
  if (t.includes('cultur')) return ['[tourism=museum]', '[historic]', '[amenity=theatre]']
  if (t.includes('relax')) return ['[tourism=spa]', '[leisure=resort]', '[natural=beach]']
  return ['[tourism=attraction]']
}

// Verify place existence via Wikipedia search (returns true if a matching page found)
async function verifyWithWikipedia(name) {
  if (!fetch) return false
  try {
    const q = encodeURIComponent(name)
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&format=json&utf8=1&origin=*`
    const r = await fetch(url)
    if (!r.ok) return false
    const js = await r.json()
    return js && js.query && js.query.search && js.query.search.length > 0
  } catch (e) {
    return false
  }
}

// Helper: simple deterministic fallback generator
function fallbackItinerary({ destination, days, travelType }){
  const placesPool = {
    Adventure: ['Uluwatu Cliff', 'Mount Batur Hike', 'Nusa Penida Snorkel', 'Tegalalang Rice Terrace', 'Ayung River Rafting'],
    Romantic: ['Sunset Beach', 'Couples Spa', 'Private Dinner Cove', 'Lover\'s Viewpoint', 'Island Cruise'],
    Cultural: ['Ancient Temple', 'Local Market', 'Heritage Museum', 'Traditional Village', 'Artisan Workshops'],
    Relaxation: ['Beach Resort', 'Spa Retreat', 'Seaside Cafe', 'Yoga Pavilion', 'Botanical Garden']
  }

  const pool = placesPool[travelType] || placesPool.Relaxation
  // pick unique places
  const daysArr = Array.from({length: Math.max(1, Number(days))}, (_,i)=>i+1)
  const used = new Set()
  return daysArr.map(d => {
    const items = []
    for(let i=0;i<3;i++){
      // pick next unused from pool (cyclic)
      const cand = pool.find(p => !used.has(p)) || pool[(d+i) % pool.length]
      used.add(cand)
      items.push({ place: cand, time: i===0? 'Morning' : i===1? 'Afternoon' : 'Evening', desc: `${cand} experience for ${travelType.toLowerCase()}` })
    }
    return { day: d, items }
  })
}

app.post('/api/suggest', async (req, res) => {
  const body = req.body || {}
  const { destination = '', days = 3, travelType = 'Relaxation' } = body

  // if GEMINI_API_KEY provided in env, attempt to call Gemini (pseudo)
  // First, try to fetch real POIs from OpenStreetMap Overpass/Nominatim to avoid hallucinations
  try {
    const geo = await geocodeDestination(destination)
    if (geo) {
      // include travelType filters in Overpass query (not implemented as tag filters in QL here but used to prioritize)
      const candidates = await queryOverpassPOIs(geo.lat, geo.lon, 25000, 400)
      if (candidates && candidates.length > 0) {
        // verify with Wikipedia and prioritize verified places
        const verified = []
        const unverified = []
        for (const c of candidates) {
          // attempt wikipedia verification (don't block too long)
          // eslint-disable-next-line no-await-in-loop
          const ok = await verifyWithWikipedia(c.name).catch(() => false)
          if (ok) verified.push(c)
          else unverified.push(c)
          if (verified.length >= Math.max(1, Number(days))*3) break
        }

        let selected = verified.slice()
        if (selected.length < Math.max(1, Number(days))*3) selected = selected.concat(unverified.slice(0, Math.max(0, Math.max(1, Number(days))*3 - selected.length)))
        // map into itinerary days, 3 per day
        const itinerary = []
        let idx = 0
        for (let d = 1; d <= Math.max(1, Number(days)); d++) {
          const items = []
          for (let k = 0; k < 3; k++) {
            const cand = selected[idx % selected.length]
            idx++
            items.push({ place: cand.name, time: k===0? 'Morning' : k===1? 'Afternoon' : 'Evening', desc: '' , lat: cand.lat, lon: cand.lon, category: cand.category })
          }
          itinerary.push({ day: d, items })
        }

  // if Gemini key available, ask Gemini to enrich descriptions for these selected places
        if (process.env.GEMINI_API_KEY) {
          try {
            // Build a prompt containing the selected places and asking for 1-2 sentence descriptions per place
            const flatPlaces = selected.map(s => `${s.name} (${s.category || 'place'})`).join('; ')
            const enrichPrompt = `You are a travel assistant. Given the following list of real places: ${flatPlaces}. For each place, produce a short (1-2 sentence) description and a reason why it's recommended for a ${travelType} trip in ${destination}. Return a JSON array of objects with {"name","description"}. Return ONLY valid JSON.`

            const model = process.env.GENERATIVE_MODEL || 'models/gemini-1.5'
            const url = `https://generativelanguage.googleapis.com/v1/${model}:generate?key=${process.env.GEMINI_API_KEY}`
            const payload = { prompt: { text: enrichPrompt }, temperature: 0.2, maxOutputTokens: 512 }
            const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
            if (resp.ok) {
              const data = await resp.json()
              let modelText = JSON.stringify(data)
              if (data.candidates && data.candidates[0]) {
                const cand = data.candidates[0]
                if (typeof cand === 'string') modelText = cand
                else if (cand.output && Array.isArray(cand.output)) modelText = cand.output.map(o => (o.content || []).map(c => c.text || '').join('')).join('\n')
              } else if (data.output) {
                modelText = data.output.map(o => (o.content || []).map(c => c.text || '').join('')).join('\n')
              }
              // try parse
              try {
                const parsed = JSON.parse(modelText)
                // merge descriptions into itinerary
                const descMap = new Map(parsed.map(p => [p.name.trim().toLowerCase(), p.description]))
                for (const day of itinerary) {
                  for (const it of day.items) {
                    const key = it.place.trim().toLowerCase()
                    if (descMap.has(key)) it.desc = descMap.get(key)
                    else it.desc = `${it.place} — a recommended ${it.category || 'place'} for ${travelType.toLowerCase()} travellers.`
                  }
                }
                return res.json({ status: 'ok', itinerary })
              } catch (e) {
                console.warn('Could not parse enrichment JSON from model; returning basic itinerary')
                // fall through to return itinerary without enriched descs
                for (const day of itinerary) for (const it of day.items) if (!it.desc) it.desc = `${it.place} — a recommended ${it.category || 'place'} for ${travelType.toLowerCase()} travellers.`
                return res.json({ status: 'ok', itinerary })
              }
            }
          } catch (e) {
            console.warn('Gemini enrichment failed, returning basic itinerary', e && e.message)
            return res.json({ status: 'ok', itinerary })
          }
        }

        // if no gemini key, return itinerary with simple descriptions
        for (const day of itinerary) for (const it of day.items) if (!it.desc) it.desc = `${it.place} — a recommended ${it.category || 'place'} for ${travelType.toLowerCase()} travellers.`
        return res.json({ status: 'ok', itinerary })
      }
    }
  } catch (e) {
    console.warn('OSM lookup failed, falling back to LLM/fallback generator', e && e.message)
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      // Build a conservative prompt asking for JSON output
      const prompt = `You are a travel assistant. Given destination: ${destination}, days: ${days}, travelType: ${travelType}. Return a JSON object with a top-level array named \"days\" with ${days} elements. Each element must have \"day\" (number) and \"items\" (array of 3 objects with \"place\", \"time\", \"desc\"). Places must not repeat across days. Return ONLY valid JSON.`

      const model = process.env.GENERATIVE_MODEL || 'models/gemini-1.5'
      const url = `https://generativelanguage.googleapis.com/v1/${model}:generate?key=${process.env.GEMINI_API_KEY}`

      const payload = {
        prompt: { text: prompt },
        temperature: 0.2,
        maxOutputTokens: 512
      }

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!resp.ok) {
        const txt = await resp.text()
        throw new Error(`LLM call failed: ${resp.status} ${txt}`)
      }

      const data = await resp.json()

      // Try several possible response shapes to extract the text output
      let modelText = null
      // Google generative responses often include 'candidates' or 'output' fields
      if (data.candidates && data.candidates[0]) {
        // candidate could be a string or object with content
        const cand = data.candidates[0]
        if (typeof cand === 'string') modelText = cand
        else if (cand.output && Array.isArray(cand.output) && cand.output[0] && cand.output[0].content) {
          // content array
          modelText = cand.output.map(o => o.content).flat().map(c => c.text || c).join('\n')
        } else if (cand.content) {
          modelText = typeof cand.content === 'string' ? cand.content : JSON.stringify(cand.content)
        }
      }
      if (!modelText && data.output && Array.isArray(data.output)) {
        // fallback: join text pieces
        modelText = data.output.map(o => (o.content || []).map(c => c.text || '').join('')).join('\n')
      }
      if (!modelText && data.result) {
        modelText = data.result
      }

      // Final fallback: attempt to stringify entire response
      if (!modelText) modelText = JSON.stringify(data)

      // Try to parse JSON from model text
      try {
        const parsed = JSON.parse(modelText)
        if (parsed && parsed.days) return res.json({ status: 'ok', itinerary: parsed.days })
      } catch (e) {
        // attempt to extract JSON substring
        const start = modelText.indexOf('{')
        const end = modelText.lastIndexOf('}')
        if (start !== -1 && end !== -1 && end > start) {
          try {
            const sub = modelText.slice(start, end+1)
            const parsed = JSON.parse(sub)
            if (parsed && parsed.days) return res.json({ status: 'ok', itinerary: parsed.days })
          } catch (e2) {
            console.warn('Could not parse JSON from model response')
          }
        }
      }

      // If parsing failed, fall back to deterministic generator
      console.warn('Model returned unexpected format; falling back to deterministic generator')
    } catch (err) {
      console.error('Gemini call failed, falling back', err && err.message ? err.message : err)
    }
  }

  // fallback deterministic generator
  const itinerary = fallbackItinerary({ destination, days, travelType })
  res.json({ status: 'ok', itinerary })
})

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`))
