// The three signed-in areas: who may use each one, its navigation and the copy for pages that
// are still to be built. Icons are Lucide names (see iconMap.js).
//
// Navigation items:
// - path: inside the area ('' is the area's home). `to` instead links outside it.
// - tab: shown in the phone tab bar (at most four; "More" lists everything). short: its tab label.
// - footer: sits at the bottom of the side rail instead of in the main list.
// - soon: what the page will hold and the build phase that brings it (docs/MVP_SPEC.md, 13).

import { areaRoots } from './areaRoots.js'

const PHASES = {
  1: 'Phase 1 · Identity and profiles',
  2: 'Phase 2 · Opportunities and search',
  3: 'Phase 3 · Applications and messages',
  4: 'Phase 4 · Admin and trust',
}

const soon = (phase, body) => ({ phase: PHASES[phase], body })

export const appAreas = [
  {
    id: 'talent',
    accountType: 'talent',
    base: areaRoots.talent,
    label: 'Talent',
    navLabel: 'Your workroom',
    homeLabel: 'HireNGO, your workroom home',
    search: { to: '/jobs' },
    nav: [
      {
        id: 'home',
        path: '',
        label: 'Home',
        icon: 'House',
        tab: true,
        soon: soon(2, 'Roles picked for your causes and skills, the latest on your applications and a short to-do list.'),
      },
      { id: 'find', to: '/jobs', label: 'Find roles', icon: 'Search', tab: true },
      {
        id: 'applications',
        path: 'applications',
        label: 'Applications',
        icon: 'FileText',
        tab: true,
        soon: soon(3, 'Every role you have applied to, with a timeline of each step and the NGO’s messages.'),
      },
      {
        id: 'messages',
        path: 'messages',
        label: 'Messages',
        icon: 'MessagesSquare',
        tab: true,
        soon: soon(3, 'One conversation for each application, so nothing gets lost in your inbox.'),
      },
      {
        id: 'profile',
        path: 'profile',
        label: 'Profile',
        icon: 'UserRound',
        soon: soon(1, 'Your causes, skills, experience and CV, with a small loom that fills as your profile grows.'),
      },
      {
        id: 'saved',
        path: 'saved',
        label: 'Saved',
        icon: 'Bookmark',
        soon: soon(3, 'Roles you have saved, and searches that email you when new roles match.'),
      },
      {
        id: 'settings',
        path: 'settings',
        label: 'Settings',
        icon: 'Settings',
        footer: true,
        soon: soon(1, 'Your sign-in details, email preferences, privacy, and exporting or deleting your data.'),
      },
    ],
  },
  {
    id: 'ngo',
    accountType: 'ngo',
    base: areaRoots.ngo,
    label: 'NGO',
    navLabel: 'Your organization',
    homeLabel: 'HireNGO, your organization home',
    nav: [
      {
        id: 'overview',
        path: '',
        label: 'Overview',
        icon: 'LayoutDashboard',
        tab: true,
        soon: soon(2, 'Your open roles and new applicants at a glance.'),
      },
      {
        id: 'opportunities',
        path: 'opportunities',
        label: 'Opportunities',
        icon: 'Briefcase',
        tab: true,
        short: 'Roles',
        soon: soon(2, 'Post roles with a step-by-step wizard, then publish, pause or close them.'),
      },
      {
        id: 'messages',
        path: 'messages',
        label: 'Messages',
        icon: 'MessagesSquare',
        tab: true,
        soon: soon(3, 'Conversations with applicants, one for each application.'),
      },
      {
        id: 'profile',
        path: 'profile',
        label: 'Organization',
        icon: 'Building2',
        tab: true,
        short: 'Profile',
        soon: soon(1, 'Your public profile: mission, causes, locations and impact.'),
      },
      {
        id: 'verification',
        path: 'verification',
        label: 'Verification',
        icon: 'BadgeCheck',
        soon: soon(1, 'Upload your registration documents and follow the review until your badge is granted.'),
      },
      {
        id: 'team',
        path: 'team',
        label: 'Team',
        icon: 'Users',
        soon: soon(1, 'Invite colleagues as Admins or Recruiters and manage what they can do.'),
      },
      {
        id: 'settings',
        path: 'settings',
        label: 'Settings',
        icon: 'Settings',
        footer: true,
        soon: soon(1, 'Your sign-in details and email preferences.'),
      },
    ],
  },
  {
    id: 'staff',
    accountType: 'staff',
    base: areaRoots.staff,
    label: 'Admin',
    navLabel: 'Platform admin',
    homeLabel: 'HireNGO, admin home',
    nav: [
      {
        id: 'dashboard',
        path: '',
        label: 'Dashboard',
        icon: 'LayoutDashboard',
        tab: true,
        soon: soon(4, 'Pending verifications, roles in review, open reports and this week’s sign-ups.'),
      },
      {
        id: 'verifications',
        path: 'verifications',
        label: 'Verifications',
        icon: 'ShieldCheck',
        tab: true,
        soon: soon(4, 'The queue of NGOs waiting for review, oldest first, with their documents.'),
      },
      {
        id: 'opportunities',
        path: 'opportunities',
        label: 'Roles in review',
        icon: 'ClipboardCheck',
        soon: soon(4, 'Roles held back by the scam checks, to approve or reject.'),
      },
      {
        id: 'contact',
        path: 'contact',
        label: 'Messages',
        icon: 'Inbox',
        soon: soon(4, 'Messages sent through the Contact us page, to reply to and mark handled.'),
      },
      {
        id: 'reports',
        path: 'reports',
        label: 'Reports',
        icon: 'Flag',
        tab: true,
        soon: soon(4, 'Reported roles, NGOs and messages, by severity.'),
      },
      {
        id: 'users',
        path: 'users',
        label: 'Users',
        icon: 'UsersRound',
        soon: soon(4, 'Find any account, see its history and suspend it when needed.'),
      },
      {
        id: 'organizations',
        path: 'organizations',
        label: 'Organizations',
        icon: 'Building',
        soon: soon(4, 'Every NGO on the platform, with its verification and team.'),
      },
      {
        id: 'lists',
        path: 'lists',
        label: 'Lists',
        icon: 'ListChecks',
        soon: soon(4, 'The causes, skills and cities people choose from.'),
      },
      {
        id: 'faq',
        path: 'faq',
        label: 'FAQ',
        icon: 'CircleQuestionMark',
        soon: soon(4, 'The questions on the public FAQ page, to add, edit, reorder and hide.'),
      },
      {
        id: 'audit-log',
        path: 'audit-log',
        label: 'Audit log',
        icon: 'ScrollText',
        soon: soon(4, 'A record of every admin action: who did what, and when.'),
      },
      {
        id: 'settings',
        path: 'settings',
        label: 'Settings',
        icon: 'Settings',
        footer: true,
        soon: soon(1, 'Your name, password and the devices you are signed in on.'),
      },
    ],
  },
]

// Copy for the shell around every area.
export const appShell = {
  skipLink: 'Skip to content',
  rail: {
    collapse: 'Collapse menu',
    expand: 'Expand menu',
  },
  tabs: {
    more: 'More',
    sheetTitle: 'Menu',
    close: 'Close menu',
  },
  search: {
    label: 'Search roles',
    placeholder: 'Search roles, causes or cities',
  },
  account: {
    label: 'Account menu',
    settings: 'Settings',
    publicSite: 'Visit the public site',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    signOutFailed: 'Could not sign out. Please try again.',
    types: { talent: 'Talent account', ngo: 'NGO account', staff: 'Staff account' },
  },
  page: {
    greeting: 'Welcome back,', // followed by the person's first name
    soonLabel: 'Coming in',
    soonNote: 'This part of HireNGO is being woven now. The page and its menu link are already in place.',
  },
  notFound: {
    meta: { title: 'Page not found' },
    heading: { lead: 'This page is', emphasis: 'not here' },
    body: 'The link may be old, or the page may belong to another area.',
    action: 'Back to your home',
  },
  problems: {
    loading: 'Loading your account',
    error: {
      heading: { lead: 'We could not load', emphasis: 'your account' },
      body: 'Check your connection and try again. If it keeps happening, the server may be restarting.',
      action: 'Try again',
    },
    suspended: {
      heading: { lead: 'Your account is', emphasis: 'suspended' },
      body: 'You cannot use HireNGO while it is suspended. Write to us if you think this is a mistake.',
      action: 'Sign out',
    },
  },
}
