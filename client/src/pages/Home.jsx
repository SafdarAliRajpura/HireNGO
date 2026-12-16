import Hero from '../components/home/Hero.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import ImpactMetrics from '../components/home/ImpactMetrics.jsx'
import PartnerMarquee from '../components/home/PartnerMarquee.jsx'
import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'

const { meta } = pages.home

export default function Home() {
  usePageMeta(meta)

  return (
    <>
      <Hero />
      <PartnerMarquee />
      <ImpactMetrics />
      <HowItWorks />
    </>
  )
}
