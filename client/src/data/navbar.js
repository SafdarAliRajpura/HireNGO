// Copy for the navbar and mobile menu. The links themselves live in navLinks.js.
import { areaRoots } from './areaRoots.js'

export const navbar = {
  homeLabel: 'HireNGO home',
  desktopNavLabel: 'Main',
  mobileNavLabel: 'Main menu',
  menu: {
    open: 'Open menu',
    close: 'Close menu',
  },
  // signedIn: where the button goes for each signed-in account type. An action with this map is
  // hidden for account types it does not list (only NGOs post roles). See lib/navActions.js.
  actions: [
    {
      id: 'post-job',
      label: 'Post a Job',
      to: '/signup?as=ngo',
      signedIn: { ngo: `${areaRoots.ngo}/opportunities/new` },
      variant: 'secondary',
    },
    { id: 'volunteer', label: 'Volunteer', to: '/jobs?type=volunteer', variant: 'primary' },
  ],
  account: {
    visitorLabel: 'Log in or sign up',
    memberLabel: 'Your account',
    eyebrow: 'Join HireNGO',
    pitch: 'Find meaningful work and volunteering, or the people your cause needs.',
    logIn: { label: 'Log in', to: '/login' },
    signUp: { label: 'Sign up', to: '/signup' },
    workroom: 'Go to your workroom',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    signOutFailed: 'Could not sign out. Please try again.',
    signedOut: 'You are signed out.',
    types: { talent: 'Talent account', ngo: 'NGO account', staff: 'Staff account' },
  },
}
