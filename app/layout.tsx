import type { Metadata } from "next";
import { Inter_Tight, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Headings font. Inter Tight is a variable font, so weights 300 and 600 are both available.
// next/font downloads it at build time and serves it from our own site (no request to Google).
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

// Font for everything else (body, labels, inputs, buttons).
// Note: Instrument Sans only comes in weights 400-700 on Google Fonts.
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Pages set their own title, e.g. "Sign in" becomes "Sign in | Surge Smart Timesheet".
  title: {
    default: "Surge Smart Timesheet",
    template: "%s | Surge Smart Timesheet",
  },
  description: "Timesheets for the Surge Global team.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${instrumentSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
