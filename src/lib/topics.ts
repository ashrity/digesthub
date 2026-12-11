export type IconName =
  | "car"
  | "chart"
  | "chip"
  | "sparkles"
  | "briefcase"
  | "globe"
  | "columns"
  | "beaker"
  | "heart"
  | "trophy"
  | "puzzle"
  | "film"
  | "rocket"
  | "sun"
  | "plane"
  | "fork"
  | "news";

export interface Feed {
  /** Publisher name shown as the source in the email. */
  name: string;
  url: string;
}

export interface Topic {
  id: string;
  label: string;
  /** One line shown on the topic card. */
  blurb: string;
  icon: IconName;
  /** Shown in the main grid. Other topics appear only as suggestions. */
  featured?: boolean;
  /** Publisher feeds dedicated to this topic. */
  feeds: Feed[];
  /** Google News search used to widen coverage beyond the feeds. */
  query: string;
  /** Topic ids suggested once this topic is picked. */
  related: string[];
}

const f = (name: string, url: string): Feed => ({ name, url });

export const TOPICS: Topic[] = [
  // ── Automotive ────────────────────────────────────────────────────────
  {
    id: "automotive",
    label: "Cars & Automotive",
    blurb: "New models, reviews and industry moves",
    icon: "car",
    featured: true,
    feeds: [
      f("Motor1", "https://www.motor1.com/rss/news/all/"),
      f("Car and Driver", "https://www.caranddriver.com/rss/all.xml/"),
      f("The Drive", "https://www.thedrive.com/feed"),
      f("Carscoops", "https://www.carscoops.com/feed/"),
      f("Road & Track", "https://www.roadandtrack.com/rss/all.xml/"),
      f("Autocar", "https://www.autocar.co.uk/rss"),
      f("Jalopnik", "https://jalopnik.com/rss"),
    ],
    query: "new car OR automaker OR automotive",
    related: ["new-cars", "evs", "f1", "motorsport", "car-industry", "motorcycles", "classic-cars"],
  },
  {
    id: "new-cars",
    label: "New Car Reveals",
    blurb: "Debuts, redesigns and launch dates",
    icon: "car",
    feeds: [],
    query: "car (revealed OR unveiled OR debuts OR \"first look\" OR redesign)",
    related: ["automotive", "evs"],
  },
  {
    id: "evs",
    label: "Electric Vehicles",
    blurb: "EVs, batteries and charging",
    icon: "car",
    feeds: [
      f("Electrek", "https://electrek.co/feed/"),
      f("InsideEVs", "https://insideevs.com/rss/news/all/"),
    ],
    query: "electric vehicle OR EV charging OR EV battery",
    related: ["automotive", "climate"],
  },
  {
    id: "f1",
    label: "Formula 1",
    blurb: "Race weekends, teams and drivers",
    icon: "trophy",
    feeds: [
      f("Motorsport.com", "https://www.motorsport.com/rss/f1/news/"),
      f("Autosport", "https://www.autosport.com/rss/feed/f1"),
    ],
    query: "Formula 1 OR F1 Grand Prix",
    related: ["motorsport", "automotive"],
  },
  {
    id: "motorsport",
    label: "Motorsport",
    blurb: "NASCAR, IndyCar, endurance and rally",
    icon: "trophy",
    feeds: [],
    query: "NASCAR OR IndyCar OR WEC OR IMSA OR WRC rally",
    related: ["f1", "automotive"],
  },
  {
    id: "car-industry",
    label: "Auto Industry",
    blurb: "Sales, recalls, plants and deals",
    icon: "briefcase",
    feeds: [],
    query: "automaker (sales OR recall OR plant OR tariff OR earnings)",
    related: ["automotive", "business"],
  },
  {
    id: "motorcycles",
    label: "Motorcycles",
    blurb: "New bikes and riding news",
    icon: "car",
    feeds: [f("RideApart", "https://www.rideapart.com/rss/news/all/")],
    query: "motorcycle (new OR unveiled OR review)",
    related: ["automotive"],
  },
  {
    id: "classic-cars",
    label: "Classic Cars",
    blurb: "Auctions, restorations and collectors",
    icon: "car",
    feeds: [],
    query: "classic car OR collector car auction OR restomod",
    related: ["automotive"],
  },

  // ── Money ─────────────────────────────────────────────────────────────
  {
    id: "finance",
    label: "Finance & Markets",
    blurb: "Markets, banks and money news",
    icon: "chart",
    featured: true,
    feeds: [
      f("CNBC", "https://www.cnbc.com/id/10000664/device/rss/rss.html"),
      f("MarketWatch", "https://feeds.marketwatch.com/marketwatch/topstories/"),
    ],
    query: "financial markets OR Wall Street OR banking",
    related: ["crypto", "stocks", "economy", "personal-finance", "real-estate", "startups"],
  },
  {
    id: "crypto",
    label: "Crypto",
    blurb: "Bitcoin, Ethereum and regulation",
    icon: "chart",
    feeds: [
      f("Cointelegraph", "https://cointelegraph.com/rss"),
      f("Decrypt", "https://decrypt.co/feed"),
    ],
    query: "cryptocurrency OR bitcoin OR ethereum",
    related: ["finance", "stocks"],
  },
  {
    id: "stocks",
    label: "Stock Market",
    blurb: "Indexes, earnings and big movers",
    icon: "chart",
    feeds: [],
    query: "stock market OR S&P 500 OR Nasdaq OR earnings report",
    related: ["finance", "economy"],
  },
  {
    id: "economy",
    label: "Economy",
    blurb: "Inflation, jobs and the Fed",
    icon: "chart",
    feeds: [f("CNBC", "https://www.cnbc.com/id/20910258/device/rss/rss.html")],
    query: "economy OR inflation OR Federal Reserve OR jobs report",
    related: ["finance", "business"],
  },
  {
    id: "personal-finance",
    label: "Personal Finance",
    blurb: "Rates, saving and retirement",
    icon: "chart",
    feeds: [f("NerdWallet", "https://www.nerdwallet.com/blog/feed/")],
    query: "personal finance OR mortgage rates OR retirement savings",
    related: ["finance", "real-estate"],
  },
  {
    id: "real-estate",
    label: "Real Estate",
    blurb: "Housing market and mortgages",
    icon: "chart",
    feeds: [f("HousingWire", "https://www.housingwire.com/feed/")],
    query: "housing market OR real estate OR home prices",
    related: ["finance", "economy"],
  },
  {
    id: "startups",
    label: "Startups & VC",
    blurb: "Funding rounds, launches and exits",
    icon: "briefcase",
    feeds: [f("Crunchbase News", "https://news.crunchbase.com/feed/")],
    query: "startup funding OR venture capital OR Series A",
    related: ["technology", "business"],
  },

  // ── Technology ────────────────────────────────────────────────────────
  {
    id: "technology",
    label: "Technology",
    blurb: "Big tech, products and the web",
    icon: "chip",
    featured: true,
    feeds: [
      f("TechCrunch", "https://techcrunch.com/feed/"),
      f("The Verge", "https://www.theverge.com/rss/index.xml"),
      f("Ars Technica", "https://feeds.arstechnica.com/arstechnica/index"),
      f("Engadget", "https://www.engadget.com/rss.xml"),
    ],
    query: "technology news",
    related: ["ai", "cybersecurity", "gadgets", "startups", "space", "gaming"],
  },
  {
    id: "ai",
    label: "Artificial Intelligence",
    blurb: "Models, labs and how AI is used",
    icon: "sparkles",
    featured: true,
    feeds: [f("TechCrunch", "https://techcrunch.com/category/artificial-intelligence/feed/")],
    query: "artificial intelligence OR AI model OR generative AI",
    related: ["technology", "startups", "cybersecurity"],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity",
    blurb: "Breaches, exploits and defenses",
    icon: "chip",
    feeds: [
      f("BleepingComputer", "https://www.bleepingcomputer.com/feed/"),
      f("The Hacker News", "https://feeds.feedburner.com/TheHackersNews"),
      f("Krebs on Security", "https://krebsonsecurity.com/feed/"),
    ],
    query: "cybersecurity OR data breach OR ransomware",
    related: ["technology", "ai"],
  },
  {
    id: "gadgets",
    label: "Gadgets",
    blurb: "Phones, laptops and wearables",
    icon: "chip",
    feeds: [],
    query: "smartphone OR laptop OR wearable (launch OR review OR announced)",
    related: ["technology", "gaming"],
  },

  // ── News ──────────────────────────────────────────────────────────────
  {
    id: "business",
    label: "Business",
    blurb: "Companies, deals and leadership",
    icon: "briefcase",
    featured: true,
    feeds: [
      f("CNBC", "https://www.cnbc.com/id/10001147/device/rss/rss.html"),
      f("BBC News", "https://feeds.bbci.co.uk/news/business/rss.xml"),
    ],
    query: "business news OR merger OR acquisition",
    related: ["economy", "startups", "stocks", "car-industry"],
  },
  {
    id: "world",
    label: "World News",
    blurb: "The day's major global stories",
    icon: "globe",
    featured: true,
    feeds: [
      f("BBC News", "https://feeds.bbci.co.uk/news/world/rss.xml"),
      f("NPR", "https://feeds.npr.org/1001/rss.xml"),
    ],
    query: "world news",
    related: ["politics", "business", "climate"],
  },
  {
    id: "politics",
    label: "US Politics",
    blurb: "Washington, policy and elections",
    icon: "columns",
    featured: true,
    feeds: [
      f("NPR", "https://feeds.npr.org/1014/rss.xml"),
      f("The Hill", "https://thehill.com/feed/"),
    ],
    query: "US politics OR Congress OR White House",
    related: ["world", "economy"],
  },

  // ── Science & health ──────────────────────────────────────────────────
  {
    id: "science",
    label: "Science",
    blurb: "Discoveries and new research",
    icon: "beaker",
    featured: true,
    feeds: [
      f("ScienceDaily", "https://www.sciencedaily.com/rss/top/science.xml"),
      f("Phys.org", "https://phys.org/rss-feed/"),
      f("Nature", "https://www.nature.com/nature.rss"),
    ],
    query: "science discovery OR new study",
    related: ["space", "climate", "health"],
  },
  {
    id: "space",
    label: "Space",
    blurb: "Launches, missions and astronomy",
    icon: "rocket",
    featured: true,
    feeds: [
      f("Space.com", "https://www.space.com/feeds/all"),
      f("SpaceNews", "https://spacenews.com/feed/"),
      f("NASASpaceflight", "https://www.nasaspaceflight.com/feed/"),
    ],
    query: "space launch OR NASA OR SpaceX",
    related: ["science", "technology"],
  },
  {
    id: "climate",
    label: "Climate & Energy",
    blurb: "Climate science, policy and power",
    icon: "sun",
    featured: true,
    feeds: [
      f("Inside Climate News", "https://insideclimatenews.org/feed/"),
      f("Grist", "https://grist.org/feed/"),
      f("Carbon Brief", "https://www.carbonbrief.org/feed/"),
    ],
    query: "climate change OR renewable energy",
    related: ["science", "evs"],
  },
  {
    id: "health",
    label: "Health",
    blurb: "Medicine, public health and wellness",
    icon: "heart",
    featured: true,
    feeds: [
      f("STAT", "https://www.statnews.com/feed/"),
      f("NPR", "https://feeds.npr.org/1128/rss.xml"),
    ],
    query: "health news OR medical research",
    related: ["science", "fitness"],
  },
  {
    id: "fitness",
    label: "Fitness & Nutrition",
    blurb: "Training, diet and recovery",
    icon: "heart",
    feeds: [],
    query: "fitness OR nutrition OR exercise study",
    related: ["health"],
  },

  // ── Sports & culture ──────────────────────────────────────────────────
  {
    id: "sports",
    label: "Sports",
    blurb: "Scores, trades and headlines",
    icon: "trophy",
    featured: true,
    feeds: [
      f("ESPN", "https://www.espn.com/espn/rss/news"),
      f("BBC Sport", "https://feeds.bbci.co.uk/sport/rss.xml"),
      f("CBS Sports", "https://www.cbssports.com/rss/headlines/"),
    ],
    query: "sports news",
    related: ["nfl", "nba", "soccer", "f1", "motorsport"],
  },
  {
    id: "nfl",
    label: "NFL",
    blurb: "Games, injuries and trades",
    icon: "trophy",
    feeds: [],
    query: "NFL",
    related: ["sports"],
  },
  {
    id: "nba",
    label: "NBA",
    blurb: "Games, trades and standings",
    icon: "trophy",
    feeds: [],
    query: "NBA",
    related: ["sports"],
  },
  {
    id: "soccer",
    label: "Soccer",
    blurb: "Premier League, MLS and Europe",
    icon: "trophy",
    feeds: [],
    query: "soccer OR Premier League OR Champions League OR MLS",
    related: ["sports"],
  },
  {
    id: "gaming",
    label: "Gaming",
    blurb: "Releases, studios and hardware",
    icon: "puzzle",
    featured: true,
    feeds: [
      f("IGN", "https://www.ign.com/rss/articles/feed"),
      f("GameSpot", "https://www.gamespot.com/feeds/news/"),
      f("Polygon", "https://www.polygon.com/rss/index.xml"),
      f("PC Gamer", "https://www.pcgamer.com/rss/"),
    ],
    query: "video game (release OR announced OR review)",
    related: ["technology", "entertainment", "gadgets"],
  },
  {
    id: "entertainment",
    label: "Entertainment",
    blurb: "Film, TV and streaming",
    icon: "film",
    featured: true,
    feeds: [
      f("Variety", "https://variety.com/feed/"),
      f("Deadline", "https://deadline.com/feed/"),
      f("The Hollywood Reporter", "https://www.hollywoodreporter.com/feed/"),
    ],
    query: "movie OR TV series OR streaming (announced OR premiere OR box office)",
    related: ["music", "gaming"],
  },
  {
    id: "music",
    label: "Music",
    blurb: "Albums, tours and the industry",
    icon: "film",
    feeds: [],
    query: "new album OR tour announced OR music industry",
    related: ["entertainment"],
  },
  {
    id: "travel",
    label: "Travel",
    blurb: "Airlines, hotels and destinations",
    icon: "plane",
    featured: true,
    feeds: [
      f("Skift", "https://skift.com/feed/"),
      f("The Points Guy", "https://thepointsguy.com/feed/"),
    ],
    query: "travel news OR airline OR tourism",
    related: ["food"],
  },
  {
    id: "food",
    label: "Food & Dining",
    blurb: "Restaurants, chefs and trends",
    icon: "fork",
    featured: true,
    feeds: [f("Eater", "https://www.eater.com/rss/index.xml")],
    query: "restaurant news OR food trend OR chef",
    related: ["travel"],
  },
];

const BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

export const FEATURED_TOPICS = TOPICS.filter((t) => t.featured);

export const MAX_TOPICS = 12;
export const CUSTOM_PREFIX = "custom:";
const CUSTOM_MAX_LENGTH = 40;

/** Trims a free-text interest down to something safe to search for. */
export function cleanCustomPhrase(input: string): string {
  return input
    .replace(/[^\p{L}\p{N} &.'+-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CUSTOM_MAX_LENGTH)
    .trim();
}

export function customTopicKey(phrase: string): string | null {
  const cleaned = cleanCustomPhrase(phrase);
  return cleaned.length >= 2 ? CUSTOM_PREFIX + cleaned : null;
}

/** Resolves a stored topic key to a topic, or null when it is unknown. */
export function resolveTopic(key: string): Topic | null {
  const known = BY_ID.get(key);
  if (known) return known;
  if (!key.startsWith(CUSTOM_PREFIX)) return null;
  const phrase = cleanCustomPhrase(key.slice(CUSTOM_PREFIX.length));
  if (phrase.length < 2) return null;
  return {
    id: CUSTOM_PREFIX + phrase,
    label: phrase,
    blurb: "Your own topic",
    icon: "news",
    feeds: [],
    query: `"${phrase}"`,
    related: [],
  };
}

/** Keeps valid, distinct topic keys, in order, up to the limit. */
export function normalizeTopicKeys(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const topic = resolveTopic(raw);
    if (!topic) continue;
    const dedupeKey = topic.id.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    out.push(topic.id);
    if (out.length >= MAX_TOPICS) break;
  }
  return out;
}

/** Suggestions for a picked topic, leaving out what is already selected. */
export function relatedTopics(topicId: string, selected: readonly string[]): Topic[] {
  const topic = BY_ID.get(topicId);
  if (!topic) return [];
  return topic.related
    .filter((id) => !selected.includes(id))
    .map((id) => BY_ID.get(id))
    .filter((t): t is Topic => Boolean(t));
}
