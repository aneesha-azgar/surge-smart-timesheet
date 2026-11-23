import type { Metadata } from "next";
import { Instrument_Sans, Inter_Tight } from "next/font/google";
import "./globals.css";

// Surge Global design system: Inter Tight for headings (300 / 600),
// Instrument Sans for body, navigation, buttons and forms.
// Note: Google Fonts' Instrument Sans starts at weight 400 - the workbook's
// 300 weight is not available, so 400 is the lightest body weight used.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["300", "600"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Surge Smart Timesheets",
    template: "%s · Surge Smart Timesheets",
  },
  description:
    "Surge Global timesheet assistant: review suggested entries, submit your week and plan team availability.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${instrumentSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
