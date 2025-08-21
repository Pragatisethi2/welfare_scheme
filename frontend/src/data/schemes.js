export const schemes = [
  // 🌱 AGRICULTURE SCHEMES 🌱
  {
    type: "agriculture",
    title: "PM Kisan Samman Nidhi Yojana",
    description: "Financial support of ₹6,000 per year to eligible farmers.",
    benefits: ["₹6,000 per year in three installments"],
    eligibility: { caste:"ST",minority: "Yes",gender: "Male", crop: "Any", land: "<=2" },
    applyUrl: "https://pmkisan.gov.in/",
  },
  {
    type: "agriculture",
    title: "Kalaignar’s All Village Integrated Agriculture Development Programme",
    description: "Financial aid for small-scale farmers in Tamil Nadu.",
    benefits: ["Up to 2 hectares support", "Free irrigation"],
    eligibility: {  caste:"SC",minority: "Yes",gender: "Female", crop: "Sugarcane", land: "<=2" },
    applyUrl: "https://example.com/apply-agriculture",
  },
  {
    type: "agriculture",
    title: "Organic Farming Promotion Scheme",
    description: "Subsidies for farmers adopting organic farming.",
    benefits: ["Financial support for fertilizers", "Organic certification cost"],
    eligibility: {  caste:"OBC",minority: "Yes",gender: "Any", crop: "Wheat", land: ">=1" },
    applyUrl: "https://agriculture.tn.gov.in/",
  },
  {
    type: "agriculture",
    title: "Drip Irrigation Subsidy Scheme",
    description: "Encourages farmers to install drip irrigation systems.",
    benefits: ["50% subsidy on drip irrigation equipment"],
    eligibility: {  caste:"General",minority: "No",gender: "Female", crop: "Sugarcane", land: ">=0.5" },
    applyUrl: "https://tnhorticulture.tn.gov.in/",
  },

  // 👩‍💼 WOMEN & FEMALE SCHEMES 👩‍💼
  {
    type: "female",
    title: "Women Entrepreneurship Fund",
    description: "Financial support for women entrepreneurs in Tamil Nadu.",
    benefits: ["Low-interest loans", "Mentorship programs"],
    eligibility: { age: ">=22", income: "<500000", marital: "Single" },
    applyUrl: "https://example.com/apply-women",
  },
  {
    type: "female",
    title: "Widow Pension Scheme",
    description: "Monthly pension for destitute widows in Tamil Nadu.",
    benefits: ["₹1,000 per month pension"],
    eligibility: { age: ">=40", income: "<200000", marital: "Widow" },
    applyUrl: "https://tnwomenscheme.gov.in/",
  },
  {
    type: "female",
    title: "Marriage Assistance Scheme",
    description: "Financial assistance for marriage expenses of women.",
    benefits: ["₹25,000 cash", "8 grams 22-carat gold coin"],
    eligibility: { age: ">=25", income: "Any", marital: "Married" },
    applyUrl: "https://example.com/apply-women",
  },
  {
    type: "female",
    title: "Pudhumai Penn Scheme",
    description: "Financial support for female students pursuing higher education.",
    benefits: ["₹1,000 per month until graduation"],
    eligibility: { age: ">=18", income: "<300000", marital: "Single" },
    applyUrl: "https://example.com/apply-women",
  },

  // 📚 EDUCATION SCHEMES 📚
  {
    type: "education",
    title: "TN Scholarship for Students",
    description: "Scholarship for economically weaker students.",
    benefits: ["100% tuition fee waiver", "Free books & hostel stay"],
    eligibility: { income: "<300000", grade: ">=80" },
    applyUrl: "https://example.com/apply-education",
  },
  {
    type: "education",
    title: "Post-Matric Scholarship (PMS)",
    description: "Scholarship for students from backward classes in Tamil Nadu.",
    benefits: ["Covers tuition fees, hostel fees, and academic expenses"],
    eligibility: { income: "<250000", grade: ">=75" },
    applyUrl: "https://ssp.tn.gov.in/",
  },
  {
    type: "education",
    title: "Chief Minister Merit Scholarship",
    description: "Scholarship for students scoring above 90% in 12th grade.",
    benefits: ["₹25,000 per year for higher studies"],
    eligibility: { income: "<500000", grade: ">=90" },
    applyUrl: "https://tnscholarships.tn.gov.in/",
  },
  {
    type: "education",
    title: "Scholarship for Differently-Abled Students",
    description: "Financial aid for students with disabilities.",
    benefits: ["₹12,000 per year financial aid"],
    eligibility: { disability: "Yes" },
    applyUrl: "https://ssp.tn.gov.in/",
  },

  // 💼 EMPLOYMENT & BUSINESS SCHEMES 💼
  {
    type: "employment",
    title: "Tamil Nadu Skill Development Scheme",
    description: "Free skill training for unemployed youth.",
    benefits: ["Free vocational training", "Job assistance"],
    eligibility: { age: "18-35" },
    applyUrl: "https://skilltn.tn.gov.in/",
  },
  {
    type: "employment",
    title: "Prime Minister's Employment Generation Programme (PMEGP)",
    description: "Financial assistance for self-employment projects.",
    benefits: ["Up to ₹25 lakh financial aid for startups"],
    eligibility: { income: "<500000", business: "New Startup" },
    applyUrl: "https://kviconline.gov.in/",
  },
  {
    type: "business",
    title: "Tamil Nadu MSME Support Fund",
    description: "Financial assistance for MSMEs in Tamil Nadu.",
    benefits: ["50% subsidy on loans up to ₹20 lakh"],
    eligibility: { business: "MSME registered" },
    applyUrl: "https://msme.tn.gov.in/",
  },

  // 🏡 HOUSING SCHEMES 🏡
  {
    type: "housing",
    title: "Tamil Nadu Urban Housing Scheme",
    description: "Affordable housing scheme for urban poor.",
    benefits: ["Interest subsidy on home loans"],
    eligibility: { income: "<600000" },
    applyUrl: "https://housing.tn.gov.in/",
  },
  {
    type: "housing",
    title: "Pradhan Mantri Awas Yojana (PMAY)",
    description: "Subsidy for affordable housing for economically weaker sections.",
    benefits: ["Subsidized home loans up to ₹2.67 lakh"],
    eligibility: { income: "<600000" },
    applyUrl: "https://pmaymis.gov.in/",
  },

  // 🚑 HEALTHCARE SCHEMES 🚑
  {
    type: "healthcare",
    title: "Tamil Nadu Free Dialysis Scheme",
    description: "Free dialysis treatment for kidney patients.",
    benefits: ["100% free dialysis in government hospitals"],
    eligibility: { income: "<300000" },
    applyUrl: "https://health.tn.gov.in/",
  },
  {
    type: "healthcare",
    title: "Ayushman Bharat Yojana",
    description: "Health insurance scheme providing coverage up to ₹5 lakh.",
    benefits: ["Cashless treatment", "Coverage for major surgeries"],
    eligibility: { income: "<500000" },
    applyUrl: "https://pmjay.gov.in/",
  },

  // 🚍 TRANSPORT SCHEMES 🚍
  {
    type: "transport",
    title: "Free Bus Travel Scheme for Women",
    description: "Free bus travel for women in Tamil Nadu.",
    benefits: ["Unlimited free travel in government buses"],
    eligibility: { gender: "Female" },
    applyUrl: "https://transport.tn.gov.in/",
  },
  {
    type: "transport",
    title: "Senior Citizen Bus Pass Scheme",
    description: "Discounted or free bus travel for senior citizens.",
    benefits: ["50% discount on fares", "Free travel for 80+ years"],
    eligibility: { age: ">=60" },
    applyUrl: "https://transport.tn.gov.in/",
  },
];
