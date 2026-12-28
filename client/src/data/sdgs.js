// The UN's 17 Sustainable Development Goals (SDGs), by number, with their official colours. The
// numbers match server/src/constants/sdgs.js. HireNGO draws its own numbered chips in these
// colours rather than using the UN's goal icons.
export const sdgs = [
  { id: 1, name: 'No Poverty', colour: '#e5243b' },
  { id: 2, name: 'Zero Hunger', colour: '#dda63a' },
  { id: 3, name: 'Good Health and Well-being', colour: '#4c9f38' },
  { id: 4, name: 'Quality Education', colour: '#c5192d' },
  { id: 5, name: 'Gender Equality', colour: '#ff3a21' },
  { id: 6, name: 'Clean Water and Sanitation', colour: '#26bde2' },
  { id: 7, name: 'Affordable and Clean Energy', colour: '#fcc30b' },
  { id: 8, name: 'Decent Work and Economic Growth', colour: '#a21942' },
  { id: 9, name: 'Industry, Innovation and Infrastructure', colour: '#fd6925' },
  { id: 10, name: 'Reduced Inequalities', colour: '#dd1367' },
  { id: 11, name: 'Sustainable Cities and Communities', colour: '#fd9d24' },
  { id: 12, name: 'Responsible Consumption and Production', colour: '#bf8b2e' },
  { id: 13, name: 'Climate Action', colour: '#3f7e44' },
  { id: 14, name: 'Life Below Water', colour: '#0a97d9' },
  { id: 15, name: 'Life on Land', colour: '#56c02b' },
  { id: 16, name: 'Peace, Justice and Strong Institutions', colour: '#00689d' },
  { id: 17, name: 'Partnerships for the Goals', colour: '#19486a' },
]

// Words shared by the goal chips, the filter and the pickers.
export const sdgCopy = {
  // What a list of goals is called next to a card's chips.
  listLabel: 'UN goals',
  // A chip's full name, for screen readers and the hover title.
  fullName: (goal) => `UN Sustainable Development Goal ${goal.id}: ${goal.name}`,
  // Read out before a chip's visible name.
  spokenPrefix: (goal) => `UN goal ${goal.id}:`,
  // One choice in the filter's list.
  option: (goal) => `${goal.id}. ${goal.name}`,
  anyGoal: 'Any goal',
  picker: {
    count: (picked, max) => `${picked} of ${max} picked`,
    full: (max) => `That is the most, ${max}. Untick one to pick another.`,
  },
}
