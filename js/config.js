// Public settings. The publishable key is safe to share: the database
// security rules (RLS) decide what it can do. Never put a secret key here.
window.APP_CONFIG = {
  SUPABASE_URL: 'https://izxitqdqtnqqatyyhhpv.supabase.co',
  SUPABASE_KEY: 'sb_publishable_nYfuy-KjcIc5t6VsKimwyQ_6AgTdX8M',
  CURRENCY: '€',
  // Shown to the customer once you have set a price. Edit to your real details.
  PAYMENT_INFO: {
    es: 'Paga por PayPal o transferencia bancaria. Te enviaré los datos por mensaje.',
    en: 'Pay by PayPal or bank transfer. I will send you the details by message.'
  }
};
