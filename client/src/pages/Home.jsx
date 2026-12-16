import { useRef } from 'react'
import Hero from '../components/home/Hero.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import ImpactMetrics from '../components/home/ImpactMetrics.jsx'
import PartnerMarquee from '../components/home/PartnerMarquee.jsx'
import ScrollThread from '../components/thread/ScrollThread.jsx'
import { pages } from '../data/pages.js'
import usePageMeta from '../hooks/usePageMeta.js'

const { meta } = pages.home

export default function Home() {
  usePageMeta(meta)
  const threadRef = useRef(null)

  return (
    <>
      <Hero />
      {/* The marigold thread draws itself down every section after the hero. */}
      <div ref={threadRef} className="relative isolate">
        <ScrollThread containerRef={threadRef} />
        <div className="relative z-10">
          <PartnerMarquee />
          <ImpactMetrics />
          <HowItWorks />
        </div>
      </div>
    </>
  )
}
