import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { RoleProvider } from "@/lib/roles";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HospitalSense",
  description: "AI Video Intelligence for hospital safety",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <RoleProvider>
      <body className="h-full bg-gray-50 text-gray-900 antialiased">
        {/* Fixed full-viewport shell */}
        <div className="h-screen flex flex-col overflow-hidden">
          {/* Top navbar spans full width */}
          <Navbar />
          {/* Below navbar: sidebar + main content */}
          <div className="flex flex-1 min-h-0">
            <Sidebar />
            <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
              {children}
            </main>
          </div>
        </div>
      </body>
      </RoleProvider>
    </html>
  );
}
