// PLACEHOLDER - replace with text approved by the company's legal team.
import { site } from '../site.js'

export const privacy = {
  title: 'Privacy Policy',
  lastUpdated: '2026-12-29',
  intro:
    'This policy explains what personal information HireNGO collects, why we collect it and the choices you have. We collect only what we need to connect people with NGOs, and we never sell your data.',
  sections: [
    {
      id: 'information-we-collect',
      heading: 'Information we collect',
      paragraphs: [
        'We collect only the information we need to run HireNGO well.',
        'This includes what you give us and a small amount that is created when you use the platform:',
      ],
      bullets: [
        'account details, such as your name, email address and phone number',
        'profile details, such as your skills, experience, causes you care about and your CV',
        'NGO details, such as registration numbers, addresses and the roles you post',
        'usage details, such as the pages you visit, your device type and approximate location',
        'messages you send us through the contact form: your name, email address, the topic and what you wrote',
      ],
    },
    {
      id: 'how-we-use-information',
      heading: 'How we use information',
      paragraphs: [
        'We use your information to run your account, show you relevant roles and volunteer opportunities, and help NGOs find the right people. We also use it to keep the platform safe, prevent fraud and improve our services.',
        'We will only send you newsletters or updates if you have asked for them, and you can stop them at any time.',
      ],
    },
    {
      id: 'sharing-with-ngos-and-employers',
      heading: 'Sharing with NGOs and employers',
      paragraphs: [
        'When you apply for a role or sign up to volunteer, we share your profile and application with that NGO so they can consider you. NGOs may only use these details for that role and must protect them.',
        'We also share data with trusted service providers who help us host and run HireNGO, or with authorities when the law requires it.',
      ],
    },
    {
      id: 'cookies-and-analytics',
      heading: 'Cookies and analytics',
      paragraphs: [
        'We use essential cookies to keep you signed in and remember your settings, such as your theme. With your consent, we also use analytics cookies to understand which pages are useful and where people get stuck.',
        'You can change your cookie choices at any time in your browser settings.',
      ],
    },
    {
      id: 'data-retention',
      heading: 'Data retention',
      paragraphs: [
        'We keep your information for as long as your account is open and for a short period after that, so we can handle any questions or disputes. Some records, such as those needed for tax or legal reasons, may be kept longer.',
        'Messages sent through the contact form are deleted automatically 12 months after they arrive.',
        'When we no longer need your information, we delete it or make it anonymous.',
      ],
    },
    {
      id: 'data-security',
      heading: 'Data security',
      paragraphs: [
        'We protect your information with encryption in transit, access controls and regular security reviews. No online service can be completely secure, so please keep your password private and let us know if you notice anything unusual.',
      ],
    },
    {
      id: 'your-rights',
      heading: 'Your rights',
      paragraphs: [
        'You stay in control of your personal information, and you can make any of these requests by writing to us.',
        'Under applicable Indian law, including the Digital Personal Data Protection Act, 2023, you can ask us to:',
      ],
      bullets: [
        'give you a summary of the personal information we hold about you',
        'correct information that is inaccurate or incomplete',
        'delete your information when it is no longer needed',
        'stop using your information where you have withdrawn your consent',
      ],
    },
    {
      id: 'childrens-privacy',
      heading: 'Children’s privacy',
      paragraphs: [
        'HireNGO is meant for people aged 18 and over, and we do not knowingly collect information from children. If you believe a child has given us their details, please contact us and we will delete them.',
      ],
    },
    {
      id: 'changes-to-this-policy',
      heading: 'Changes to this policy',
      paragraphs: [
        'We may update this policy from time to time. When we make important changes, we will tell you by email or with a notice on HireNGO, and we will always show the date of the latest version at the top of this page.',
      ],
    },
    {
      id: 'contact-and-grievance-officer',
      heading: 'Contact and grievance officer',
      paragraphs: [
        `For any question or request about your privacy, write to us at ${site.email}. We aim to reply within five working days.`,
        `If you have a complaint, you can also contact our Grievance Officer at grievance@hirengo.example or by post at our office in ${site.location}. We will acknowledge your complaint within 24 hours and resolve it within 15 days.`,
      ],
    },
  ],
}
