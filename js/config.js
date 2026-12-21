// Public settings. The publishable key is safe to share: the database
// security rules (RLS) decide what it can do. Never put a secret key here.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://izxitqdqtnqqatyyhhpv.supabase.co',
  SUPABASE_KEY: 'sb_publishable_nYfuy-KjcIc5t6VsKimwyQ_6AgTdX8M',
  CURRENCY: '€',
  // Price calculator (admin only). Example rates: change them to what you want to charge.
  PRICING: {
    perGram: 0.03,   // € per gram of filament
    perHour: 0.15,   // € per hour of print time (electricity + wear)
    baseFee: 0.50,   // € added to every order
    roundTo: 0.50    // round the suggestion up to this step
  },
  // Shown to the customer once you have set a price. Edit to your real details.
  PAYMENT_INFO: {
    es: 'Me pagas en persona la próxima vez que vaya a España.',
    en: 'You pay me in person the next time I visit Spain.'
  }
};
