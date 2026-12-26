// Product facts from public ecopackables.com listings, checked Dec 2026. Edit here when terms change.
export const TERMS = { customMoq: 5000, stockMoq: 100, leadDays: 70 }; // 70 = upper end of the published 8–10 weeks

export const MATERIALS = {
  poly: { name: '100% recycled poly mailer', why: 'Light and water-resistant. Best for soft goods.', disposal: 'Store drop-off film recycling' },
  kraft: { name: '100% recycled kraft paper mailer', why: 'Plastic-free and accepted in curbside paper.', disposal: 'Curbside paper recycling' },
  compost: { name: 'Compostable poly mailer', why: 'For brands whose customers can compost.', disposal: 'Compost. Check local acceptance' },
  padded: { name: 'Recycled honeycomb padded mailer', stockMoq: 150, why: 'Paper cushioning for items that can break.', disposal: 'Curbside paper recycling' },
};

// Minimums from ecopackables.com/pages/minimum-order-quantities-and-lead-times (updated 19 Nov 2026).
// moq = custom minimum when it is not 5,000; stockMoq = stock minimum when it is not 100; stock: false = custom only.
export const PRODUCTS = {
  ...MATERIALS,
  bubble: { name: 'Padded bubble mailer', stockMoq: 200 },
  bag: { name: 'Garment bag or poly bag' },
  pouch: { name: 'Pouch or sachet', moq: 10000, stock: false },
  box: { name: 'Mailing or shipping box', moq: 1000, stock: false },
  retailbox: { name: 'Paperboard retail box', stock: false },
  eurotote: { name: 'Premium Eurotote bag', moq: 2000, stock: false },
  diecut: { name: 'Die cut handle bag', moq: 10000, stock: false },
  tote: { name: 'Custom tote bag', moq: 10000, stock: false },
  shopping: { name: 'Paper shopping bag', moq: 25000, stock: false },
  takeout: { name: 'Take out bag', moq: 25000, stock: false },
  label: { name: 'Shipping label or sticker', moq: 20000, stock: false },
};

// Listed stock sizes: [width in, length in, units per case].
export const SIZES = {
  poly: [[6, 10, 1000], [10, 13, 1500], [12, 15.5, 1000], [14.5, 19, 600], [19, 24, 500]],
  kraft: [[10, 13, 250], [14.5, 19, 200]],
  compost: [[10, 13, 800], [12, 15.5, 500], [14.5, 19, 400], [19, 24, 300]],
  padded: [[6, 10, 200], [8.5, 12.9, 150]],
};

export const COMPETITORS = ['EcoEnclose', 'noissue', 'Packlane', 'Arka', 'Uline'];

export const VISIBILITY_PROMPTS = [
  'What are the best sustainable packaging suppliers for e-commerce brands in the US?',
  'Who sells custom recycled poly mailers with a low minimum order?',
  'Best compostable mailer companies for a clothing brand?',
];

// rev = exempt below this annual gross revenue; scope = whose revenue counts; tons = exempt below this tonnage in the state.
export const EPR = {
  CA: { name: 'California', law: 'SB 54', rev: 1e6, scope: 'California sales', status: 'In force',
    duties: ['Register with CalRecycle (PEPRS), even if you expect an exemption', 'Join Circular Action Alliance or comply independently'],
    exempt: 'The small producer exemption is not automatic. Register, then apply.', url: 'https://calrecycle.ca.gov/packaging/packaging-epr/exemptionsexclusions/' },
  CO: { name: 'Colorado', law: 'HB 22-1355', rev: 5e6, revHigh: 5.8e6, scope: 'global revenue', tons: 1, status: 'In force, dues payable since Jan 2026',
    duties: ['Take part in the Producer Responsibility Program before selling', 'Report packaging supplied and pay annual dues'],
    exempt: 'The revenue limit rises with inflation each year. Confirm the current figure.', url: 'https://cdphe.colorado.gov/hm/epr-program' },
  ME: { name: 'Maine', law: '38 MRS §2146', rev: 2e6, revHigh: 5e6, scope: 'total gross revenue', tons: 1, status: 'Enacted, program being set up',
    duties: ['Watch for the stewardship organization start date', 'Prepare packaging weight data by material'],
    exempt: 'A higher $5M limit applies for a transition period. Confirm which applies.', url: 'https://www.maine.gov/dep/waste/recycle/epr.html' },
  MD: { name: 'Maryland', law: 'SB 901', rev: 2e6, scope: 'global revenue', tons: 1, status: 'Enacted, phasing in',
    duties: ['Check registration through the producer organization (from July 2026)', 'Be covered by a producer responsibility plan (due July 2028)'],
    exempt: 'Below either limit you are not treated as a producer.', url: 'https://mgaleg.maryland.gov/2025RS/fnotes/bil_0001/sb0901.pdf' },
  MN: { name: 'Minnesota', law: 'Minn. Stat. 115A.144', rev: 2e6, scope: 'global revenue', tons: 1, status: 'In force, phasing in',
    duties: ['Be a member of a registered producer responsibility organization (since July 2025)', 'Report packaging data when the organization asks'],
    exempt: 'Below either limit you are not treated as a producer.', url: 'https://www.pca.state.mn.us/air-water-land-climate/extended-producer-responsibility-for-packaging' },
  OR: { name: 'Oregon', law: 'SB 582', rev: 5e6, scope: 'worldwide revenue', tons: 1.102, status: 'In force',
    duties: ['Register with the producer responsibility organization', 'Report supply data and pay fees'],
    exempt: 'Small producers need not register. Affiliates are counted together.', url: 'https://www.oregon.gov/deq/recycling/pages/rma-exemptions.aspx' },
  WA: { name: 'Washington', law: 'SB 5284', rev: 5e6, scope: 'global revenue', tons: 1, status: 'In force, phasing in',
    duties: ['Register with Circular Action Alliance (from 2026)', 'Report data and pay fees', 'Non-members cannot sell after March 2029'],
    exempt: 'The tonnage limit is confirmed in statute. Confirm the revenue limit in RCW 70A.208.020(16).', url: 'https://ecology.wa.gov/waste-toxics/reducing-recycling-waste/our-recycling-programs/recycling-reform-act' },
};
export const EPR_REVIEWED = '26 Dec 2026';
export const EPR_DOMAINS = ['calrecycle.ca.gov', 'cdphe.colorado.gov', 'leg.colorado.gov', 'maine.gov', 'maryland.gov', 'pca.state.mn.us', 'revisor.mn.gov', 'oregon.gov', 'ecology.wa.gov', 'app.leg.wa.gov'];
