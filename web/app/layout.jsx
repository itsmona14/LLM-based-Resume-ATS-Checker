import { ThemeProvider } from "next-themes";
import "./globals.css";

export const metadata = {
  title: "Resume ATS Checker",
  description: "AI-powered Resume ATS analysis using Groq LLM",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
