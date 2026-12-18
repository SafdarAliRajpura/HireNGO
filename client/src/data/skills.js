// Skills suggested during onboarding. People can type any other skill as well.
// byCause lists what NGOs in each cause ask for most; common suits every cause.

export const skillSuggestions = {
  byCause: {
    education: ['Teaching', 'Tutoring', 'Curriculum design', 'Mentoring'],
    healthcare: ['First aid', 'Nursing', 'Public health', 'Counselling'],
    environment: ['Field research', 'Waste management', 'Tree planting', 'GIS mapping'],
    'women-empowerment': ['Counselling', 'Legal aid', 'Financial literacy', 'Tailoring'],
    'child-welfare': ['Child care', 'Mentoring', 'Storytelling', 'Art and craft'],
    'disaster-relief': ['First aid', 'Logistics', 'Relief distribution', 'Search and rescue'],
    'animal-welfare': ['Animal care', 'Veterinary care', 'Shelter management', 'Fostering'],
    'rural-development': ['Agriculture', 'Water management', 'Microfinance', 'Community mobilisation'],
  },
  common: [
    'Communication',
    'Fundraising',
    'Social media',
    'Content writing',
    'Project management',
    'Community outreach',
    'Event planning',
    'Data entry',
    'Photography',
    'Graphic design',
    'Accounting',
    'Hindi',
    'English',
  ],
}

// How many suggestions show at once.
export const SKILL_SUGGESTION_COUNT = 14
