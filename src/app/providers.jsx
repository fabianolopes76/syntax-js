'use client'

import { ThemeProvider } from 'next-themes'
import { AuthProvider } from '@/contexts/AuthContext'
import { ACLProvider } from '@/contexts/ACLContext'

export function Providers({ children }) {
  return (
    <ThemeProvider attribute="class" disableTransitionOnChange>
      <AuthProvider>
        <ACLProvider>{children}</ACLProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
