import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from '@/components/theme-provider';
import { LanguageProvider } from '@/context/language-context';
import { 
  ptSans, 
  playfairDisplay,
  lora,
  lato,
  merriweather,
  openSans,
  cormorantGaramond,
  montserrat
} from '@/lib/fonts';

export const metadata: Metadata = {
  title: 'Story Weaver',
  description: 'A game of imaginative storytelling',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body className={`
        font-body antialiased 
        ${ptSans.variable} 
        ${playfairDisplay.variable}
        ${lora.variable}
        ${lato.variable}
        ${merriweather.variable}
        ${openSans.variable}
        ${cormorantGaramond.variable}
        ${montserrat.variable}
      `}>
        <LanguageProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster />
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
