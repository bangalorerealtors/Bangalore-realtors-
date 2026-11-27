// Groups the raw `area` / `location` text (e.g. "Hadosiddapura, off Sarjapur Road, Bangalore")
// into a short list of localities a buyer actually recognises. Used by the locality filter,
// the homepage locality list and the property cards. Pure module: no React / Supabase imports.

// First match wins, so order matters (more specific / more local rules come first).
const ZONE_RULES: [string, RegExp][] = [
  ['Central & South Bangalore', /old airport|koramangala|indiranagar|\bhsr\b|jayanagar|jp nagar|j\.p\. nagar|basavanagudi|malleshwaram|rajajinagar|dr\. rajkumar|richmond|mg road|domlur|\bbtm\b|lavelle|cunningham|sadashivanagar|frazer|shanti ?nagar|wilson garden|langford|cox town|vasanth ?nagar|seshadripuram|cubbon|ulsoor|ashok nagar|brigade road|church street|ejipura|madiwala|vijayanagar|chamrajpet|lalbagh|cv raman|rmv|shivaji nagar|kasturba/],
  ['Sarjapur Road', /sarjapur|gattahalli|yamare|hadosiddapura|haralur|harlur|dommasandra|carmelaram|kasavanahalli|chikkanayakanahalli|kodathi|kaikondrahalli|chambenahalli|doddakannelli|junnasandra|tindlu/],
  ['Electronic City & Hosur Road', /electronic city|e-city|hosur|bommasandra|begur|neraluru|chandapura|anekal|singasandra|attibele|huskur|jigani|silk board|hebbagodi|kudlu|harohalli|rajapura|choodasandra/],
  ['Bannerghatta Road', /bannerghatta|bannerghata|akshayanagar|hulimavu|arekere|gottigere|kothnur|meenakshi|bilekahalli/],
  ['Kanakapura Road', /kanakapura|anjanapura|uttarahalli|talaghattapura|thalaghattapura|vajarahalli|konanakunte|raghuvanahalli|subramanyapura|kaggalipura|gubbalala|banashankari|thathaguni/],
  ['Mysore Road', /mysore road|mysore rd|kengeri|rr nagar|rajarajeshwari|nayandahalli|bidadi|kumbalgodu|nice road|jnanabharathi|nagarbhavi|magadi|kambipura|dodderi|hemmigepura/],
  ['Hebbal & Yelahanka', /hebbal|yelahanka|jakkur|kogilu|vidyaranyapura|bellary|amruthahalli|sahakar|allasandra|judicial|rachenahalli|kodigehalli|byatarayanapura|sanjaynagar|rt nagar|new bel|mathikere|ganganagar|attur|kattigenahalli|rajanukunte/],
  ['Tumkur Road & Doddaballapur', /tumkur|nelamangala|doddaballapur|doddaballapura|dasarahalli|peenya|jalahalli|nagasandra|madanayakanahalli|strr|sompura|hesaraghatta|bagalakunte|abbigere|chikkabanavara|yeshwanthpur|makali|kammagondahalli/],
  ['Devanahalli & Airport Road', /devanahalli|airport rd|airport road|intl\.? airport|kiadb|bettenahalli|nh ?7\b|nh ?44|chikkajala|\bbial\b|vijayapura|hunasamaranahalli|sadahalli|nandi|kannamangala|chikkaballapur|kempegowda|aerospace|bagalur/],
  ['Hennur & Thanisandra', /hennur|thanisandra|kothanur|kalyan nagar|banaswadi|horamavu|babusahibpalya|kannur|kannuru|\bhbr\b|nagawara|nagavara|kammanahalli|manyata/],
  ['Outer Ring Road', /outer ring|\borr\b|marathahalli|bellandur|panathur|kadubeesanahalli|brookefield|devarabisanahalli|kundalahalli|mahadevapura|balagere/],
  ['Whitefield', /whitefield|varthur|hoodi|itpb|kadugodi|soukya|hope farm|channasandra|gunjur|sadaramangala|belathur|seegehalli|gummanahalli|siddapura|nallurhalli|thubarahalli|immadihalli|nekkundi|graphite|chikkabellandur/],
  ['Old Madras Road & KR Puram', /old madras|\bomr\b|budigere|kr puram|k\.?r\.? puram|krishnarajapura|ramamurthy|hoskote|tin factory|bidarahalli|avalahalli|virgonagar|kammasandra|rampura|tc palya/],
]

export const OTHER_ZONE = 'Other areas'

/** Cities the importer can detect. Anything else on a non-Bangalore row is shown under its city name. */
const CITY_HINTS: [string, RegExp][] = [
  ['Hyderabad', /hyderabad|secunderabad/i],
  ['Chennai', /chennai/i],
  ['Pune', /\bpune\b|pimpri|chinchwad/i],
  ['Mumbai', /mumbai|navi mumbai|thane|palghar/i],
  ['Goa', /\bgoa\b|panaji/i],
  ['Coimbatore', /coimbatore/i],
  ['Mysore', /\bmysor?e\b(?!\s*(?:road|rd|highway|main))|\bmysuru\b/i],
  ['Mandya', /\bmandya\b/i],
  ['Ahmedabad', /ahmedabad/i],
]

/**
 * Returns the locality group for a property.
 * `city` is the properties.city column; when it is not Bangalore the city itself is the group.
 */
export function getZone(location: string | null | undefined, city?: string | null): string {
  const loc = (location ?? '').replace(/&amp;/gi, '&')
  const c = (city ?? '').trim()
  if (c && !/^bang?alore|bengaluru$/i.test(c)) return c

  const parts = loc.split(',').map(p => p.trim()).filter(Boolean)
  for (let i = parts.length - 1; i >= 0; i--) {
    for (const [name, re] of CITY_HINTS) if (re.test(parts[i])) return name
  }

  const t = loc.toLowerCase()
  for (const [name, re] of ZONE_RULES) if (re.test(t)) return name
  return OTHER_ZONE
}

/** "Hadosiddapura, off Sarjapur Road, Bangalore" -> "Hadosiddapura, off Sarjapur Road" */
export function shortLocation(location: string | null | undefined): string {
  return (location ?? '')
    .replace(/&amp;/gi, '&')
    .replace(/,?\s*(?:north |south |east |west )?(?:bangalore|bengaluru)(?:\s+region)?(?:,\s*karnataka(?:\s*\d{6})?)?\s*$/i, '')
    .trim()
}
