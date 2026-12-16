// Copy for the navbar and mobile menu. The links themselves live in navLinks.js.
export const navbar = {
  homeLabel: 'HireNGO home',
  desktopNavLabel: 'Main',
  mobileNavLabel: 'Main menu',
  menu: {
    open: 'Open menu',
    close: 'Close menu',
  },
  actions: [
    { id: 'post-job', label: 'Post a Job', to: '/#search', variant: 'secondary' },
    { id: 'volunteer', label: 'Volunteer', to: '/jobs?type=volunteer', variant: 'primary' },
  ],
}
