import { HeartHandshake } from 'lucide-react'
import { site } from './data/site.js'

export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <HeartHandshake className="size-14 text-primary" strokeWidth={1.75} />
      <h1 className="text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
        {site.name}
      </h1>
      <p className="max-w-md text-base text-slate-600 sm:text-lg">
        {site.tagline}
      </p>
    </main>
  )
}
