import { site } from './site.js'

// Copy for the home page partner ribbon. The NGO count comes from stats.js.
export const partnerMarquee = {
  eyebrow: 'Our partners',
  heading: { lead: 'Woven together with', statId: 'ngos', emphasisTrail: 'NGOs' },
  subtext: 'Schools, clinics, shelters and relief teams across India hire and find volunteers here.',
  pause: {
    label: 'Pause the moving partner logos',
    pause: 'Pause logos',
    play: 'Play logos',
  },
  cta: {
    question: 'Are you an NGO?',
    label: 'Join the weave',
    href: `mailto:${site.email}`,
  },
}
