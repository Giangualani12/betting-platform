import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'EdgeBet AI — Premium AI Betting Intelligence',
  description: 'AI-powered betting picks for football and NBA. Built on probability, edge, and data.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${geist.variable} font-sans bg-slate-950 text-white antialiased`}>
        {children}
      </body>
    </html>
  )
}
