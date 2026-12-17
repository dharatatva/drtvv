/**
 * Dharatatva — Site Config (Admin-Editable · v4)
 * Logo, brand name, audio URL, WhatsApp support, intro timings & ring speed
 * sab yahin se badal sakte hain — bina HTML/CSS chhue.
 */
window.DT_CONFIG = {
  brandName: "Dharatatva",
  brandTagline: "Elements of Earth",
  logoPath: "assets/logo.svg",
  ambientAudioUrl: "",
  whatsappNumber: "919800000000",
  currency: "₹",
  // Cinematic slow-motion intro timings (milliseconds)
  timings: {
    splashSettleMs: 180,    // Clean blank parchment settle so Android splash never double-flashes
    preloaderMs: 2050,      // Calm readable 000% -> 100% counter + brass hairline
    counterSettleMs: 260,   // Quiet breath at 100%
    orbitMs: 2100,          // 9 flagship cards bloom outward & orbit smoothly
    mergeMs: 520,           // Swirling pull into stacked center deck
    mergeHoldMs: 260,       // Anticipation pause before radial blast
    blastMs: 1450,          // Slow, graceful radial explosion (smoothstep curve!)
    logoDockMs: 1250,       // Silky trackable center -> top-center glide
    bottomDockDelayMs: 220  // Soft bottom floating dock rise after logo settles
  },
  // Ultra-calm ring auto-rotation speed (degrees/sec) — ~8.5 sec per card!
  ringSpeedDegPerSec: 5.2,
  // List View dwell & preview clip timing
  listView: {
    dwellBeforeBufferMs: 950,
    bufferPreviewMs: 650,
    demoClipDurationMs: 6000
  },
  labels: {
    en: {
      loading: "LOADING...",
      skip: "Skip",
      grid: "Grid",
      list: "List",
      all: "All",
      categories: { men: "Men", women: "Women", kids: "Kids", health: "Health" },
      menuStory: "Our Story",
      menuTrack: "Track Order",
      menuFaq: "FAQ",
      menuSupport: "WhatsApp Support",
      menuReplay: "Replay Intro",
      menuLang: "Language",
      details: "Details",
      reviews: "Reviews",
      faq: "FAQ",
      addToCart: "Add to Cart",
      addedToCart: "Added",
      options: "Options",
      videoPaused: "Paused · Tap to play",
      videoPlaying: "Tap circle to pause",
      tapForDetails: "Tap image for details",
      cartTitle: "Your Bag",
      cartEmpty: "Abhi aapke bag mein koi product nahi hai.",
      cartPlaceholderNote: "Cart drawer aur checkout flow next step mein finalize honge. Abhi aap yahan selected items dekh aur adjust kar sakte hain.",
      subtotal: "Subtotal",
      clearBag: "Clear Bag",
      close: "Close",
      herbsLabel: "Key Botanicals",
      reviewsHeading: "Customer Experiences",
      faqHeading: "Frequently Asked",
      back: "Back"
    },
    hi: {
      loading: "LOAD HO RAHA HAI...",
      skip: "Skip",
      grid: "Grid",
      list: "List",
      all: "Sabhi",
      categories: { men: "Men", women: "Women", kids: "Kids", health: "Health" },
      menuStory: "Hamari Kahani",
      menuTrack: "Order Track Karein",
      menuFaq: "Sawaal-Jawaab",
      menuSupport: "WhatsApp Madad",
      menuReplay: "Intro Dobara Dekhein",
      menuLang: "Bhasha",
      details: "Jankari",
      reviews: "Reviews",
      faq: "FAQ",
      addToCart: "Bag Mein Jodein",
      addedToCart: "Jod Diya",
      options: "Size",
      videoPaused: "Ruka Hua · Tap se Play",
      videoPlaying: "Rukne ke liye circle tap karein",
      tapForDetails: "Detail ke liye photo tap karein",
      cartTitle: "Aapka Bag",
      cartEmpty: "Abhi bag khaali hai.",
      cartPlaceholderNote: "Cart drawer aur checkout flow hum agle step mein final karenge. Abhi yahan added items dikh rahe hain.",
      subtotal: "Kul Rashi",
      clearBag: "Khaali Karein",
      close: "Band Karein",
      herbsLabel: "Mukhya Jadi-Bootiyan",
      reviewsHeading: "Grahakon ke Anubhav",
      faqHeading: "Aksar Pooche Gaye Sawaal",
      back: "Peeche"
    }
  },
  brandStory: {
    heading: "Rooted in Earth, Crafted Slowly",
    paragraphs: [
      "Dharatatva began with a quiet belief: everyday care should come straight from whole roots, barks, leaves, and cold-pressed seed oils — never synthetic fillers or harsh foaming agents.",
      "Every Men, Women, Kids, and Health formulation is steeped, filtered, and prepared in small seasonal batches using traditional Ayurvedic wisdom alongside modern hygiene standards.",
      "Our dark granular churnas preserve volatile herbal aroma longer than fine powders, while our cleansers, oils, and moisturizers consolidate daily rituals into honest, all-in-one care."
    ]
  },
  globalFaqs: [
    { q: "Are all products free from synthetic preservatives?", a: "Yes — all formulations rely on natural botanical extracts, plant oils, and low-moisture granular formats with zero parabens, sulphates, or artificial colors." },
    { q: "How long does shipping take across India?", a: "Orders typically dispatch within 1–2 working days and reach most Indian pin codes in 3–6 working days." },
    { q: "Can I use a single routine for Men, Women & Kids?", a: "Yes, each collection is thoughtfully balanced for its specific skin, hair, or age profile so families can pick pure daily essentials without multi-step clutter." },
    { q: "What is the shelf life of herbal churnas and oils?", a: "Unopened bottles and granular jars stay fresh for 12–18 months when stored in a cool, dry place away from direct sunlight." }
  ]
};
