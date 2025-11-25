import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'QuizMaster',
  description: 'AI-Powered Quiz Generation - Learn with Interactive Quizzes',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
