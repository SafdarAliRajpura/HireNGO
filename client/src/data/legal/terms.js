// PLACEHOLDER - replace with text approved by the company's legal team.
import { site } from '../site.js'

export const terms = {
  title: 'Terms of Service',
  lastUpdated: '2026-12-16',
  intro:
    'These terms explain the rules for using HireNGO, whether you are looking for work, offering your time as a volunteer or posting roles for an NGO. Please read them carefully, because by using HireNGO you agree to them.',
  sections: [
    {
      id: 'acceptance-of-terms',
      heading: 'Acceptance of terms',
      paragraphs: [
        'By creating an account, browsing listings or posting a role on HireNGO, you agree to these terms and to our Privacy Policy. If you do not agree, please do not use the platform.',
        'If you use HireNGO on behalf of an NGO, you confirm that you are allowed to accept these terms for that organisation.',
      ],
    },
    {
      id: 'who-can-use-hirengo',
      heading: 'Who can use HireNGO',
      paragraphs: [
        'You must be at least 18 years old to create an account. Younger volunteers may take part only through an NGO that has the written consent of a parent or legal guardian.',
        'NGOs must be lawfully registered in India and must keep their registration details accurate and up to date.',
      ],
    },
    {
      id: 'accounts-and-security',
      heading: 'Accounts and security',
      paragraphs: [
        'You are responsible for everything that happens under your account, so keep your password private and use a strong one. Tell us straight away if you think someone else has used your account.',
        'The information in your profile must be true and complete. We may ask you to verify your identity or your organisation before you can use some features.',
      ],
    },
    {
      id: 'job-postings-and-applications',
      heading: 'Job postings and applications',
      paragraphs: [
        'NGOs must describe every paid role honestly, including its location, pay range and the main duties. Listings that ask applicants for money, or that hide the real employer, are not allowed.',
        'HireNGO is not a party to any employment agreement. Hiring decisions, contracts and payments are a matter between the NGO and the person they hire.',
      ],
    },
    {
      id: 'volunteer-engagements',
      heading: 'Volunteer engagements',
      paragraphs: [
        'Volunteer roles are unpaid, although an NGO may cover reasonable expenses such as travel or meals. NGOs must explain any risks involved and provide suitable supervision and safety measures.',
        'Volunteers should only accept commitments they can keep, and should tell the NGO early if their plans change.',
      ],
    },
    {
      id: 'user-content',
      heading: 'User content',
      paragraphs: [
        'You keep ownership of the profiles, listings, messages and other content you post on HireNGO. You give us a licence to host, display and share that content only as needed to run and promote the platform.',
        'You are responsible for your content and must have the right to share it. We may remove content that breaks these terms.',
      ],
    },
    {
      id: 'prohibited-conduct',
      heading: 'Prohibited conduct',
      paragraphs: [
        'We want HireNGO to be a safe and respectful place, and we may remove content or close accounts that break these rules.',
        'In particular, you must not:',
      ],
      bullets: [
        'post false, misleading or discriminatory listings or profiles',
        'ask applicants or volunteers for fees, deposits or personal favours',
        'harass, threaten or exploit anyone you meet through the platform',
        'collect other users’ data by scraping or other automated means',
        'try to break, overload or get around the security of the platform',
      ],
    },
    {
      id: 'intellectual-property',
      heading: 'Intellectual property',
      paragraphs: [
        'The HireNGO name, logo, design and software belong to HireNGO and its licensors. You may not copy, change or reuse them without our written permission.',
        'You may share links to listings and pages on HireNGO, as long as you do not suggest that we endorse you.',
      ],
    },
    {
      id: 'disclaimers',
      heading: 'Disclaimers',
      paragraphs: [
        'We work to check the NGOs on HireNGO, but we cannot guarantee that every listing, profile or engagement is accurate, safe or suitable for you. The platform is provided "as is" and "as available".',
        'Please use your own judgement before accepting a role or sharing personal details, and report anything that seems wrong.',
      ],
    },
    {
      id: 'limitation-of-liability',
      heading: 'Limitation of liability',
      paragraphs: [
        'To the extent the law allows, HireNGO is not liable for indirect or consequential losses arising from your use of the platform or from dealings between users. Our total liability to you for any claim is limited to the fees, if any, you paid us in the twelve months before the claim.',
      ],
    },
    {
      id: 'termination',
      heading: 'Termination',
      paragraphs: [
        'You can close your account at any time from your settings. We may suspend or close an account that breaks these terms, puts other users at risk or stays inactive for a long period.',
        'Sections that by their nature should continue, such as intellectual property and limitation of liability, still apply after an account is closed.',
      ],
    },
    {
      id: 'changes-to-these-terms',
      heading: 'Changes to these terms',
      paragraphs: [
        'We may update these terms as HireNGO grows or the law changes. When we make important changes, we will tell you by email or with a notice on the platform before they take effect.',
        'If you keep using HireNGO after the changes take effect, you accept the updated terms.',
      ],
    },
    {
      id: 'governing-law',
      heading: 'Governing law',
      paragraphs: [
        'These terms are governed by the laws of India. Any dispute arising from them or from your use of HireNGO will be subject to the exclusive jurisdiction of the courts of Ahmedabad, Gujarat.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contact',
      paragraphs: [
        `If you have a question about these terms, write to us at ${site.email}. We aim to reply within five working days.`,
        `Our registered office is in ${site.location}.`,
      ],
    },
  ],
}
