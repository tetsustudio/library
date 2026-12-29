import { ShellDemo } from '@/components/shell-demo'
import { stripScript } from '@/lib/reach'

export const metadata = { title: 'App shell demo · Tetsu library' }

// The script is out of <ShellDemo>, which builds its content again when the shell changes.
export default function AppShellPage() {
  return (
    <>
      <ShellDemo />
      <script dangerouslySetInnerHTML={{ __html: stripScript }} />
    </>
  )
}
