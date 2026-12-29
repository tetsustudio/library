import type { Metadata } from 'next'
import { Archivo, Archivo_Black, Fredoka, Golos_Text, Inter, JetBrains_Mono, Newsreader, Nunito } from 'next/font/google'
import { Toaster } from '@/components/ui/toast'
import { ALL_STYLES, bootScript } from '@/lib/styles'
import './globals.css'
import './strips.css'
import './frame.css'

// The first view uses these two. The others belong to styles, and load when a style that names them is chosen.
const golos = Golos_Text({ subsets: ['latin'], variable: '--font-golos' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', preload: false })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', preload: false })
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader', preload: false })
const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', preload: false })
const archivoBlack = Archivo_Black({ subsets: ['latin'], weight: '400', variable: '--font-archivo-black', preload: false })
const fredoka = Fredoka({ subsets: ['latin'], variable: '--font-fredoka', preload: false })

export const metadata: Metadata = {
  title: 'Tetsu library',
  description:
    `Components and design tokens for Tetsu Studio apps: a shadcn registry, the token contract with ${ALL_STYLES.length} styles, and packages for tables, reading and writing.`,
  // There is no logo mark. An empty icon keeps the browser from asking for /favicon.ico.
  icons: { icon: 'data:,' },
  metadataBase: new URL('https://library.tetsustudio.com'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [golos, inter, nunito, jetbrains, newsreader, archivo, archivoBlack, fredoka].map((f) => f.variable).join(' ')
  return (
    <html lang="en" data-style="tetsu" className={fonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
