import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import type { AppRoute, Category, StoreSettings } from '../types.ts';

interface FooterProps {
  settings: StoreSettings;
  categories: Category[];
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, categories, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#172D29] text-[#F5F3ED]">
      <div className="w-full px-6 sm:px-10 lg:px-16 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#D6C4A5]/20">
          {/* Brand Column */}
          <div>
            <h2 className="font-display text-2xl tracking-[0.04em] text-white font-bold">
              {settings.brandName}
            </h2>
            {settings.urduBrandName && (
              <p dir="rtl" lang="ur" className="font-urdu text-xl text-[#D6C4A5] mt-1">
                {settings.urduBrandName}
              </p>
            )}
            <p className="mt-2 text-xs tracking-[0.08em] uppercase text-[#D6C4A5]">
              {settings.tagline}
            </p>
            {settings.urduTagline && (
              <p dir="rtl" lang="ur" className="font-urdu text-sm text-[#F5F3ED]/85 mt-1">
                {settings.urduTagline}
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-[#C7D0CF]">
              Architectural sanitary ware, porcelain tiles, and refined bathroom fittings delivered nationwide across Pakistan.
            </p>
          </div>

          {/* Shop Categories */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6C4A5] mb-4">
              Showroom Catalog
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C7D0CF]">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'shop', category: cat.slug })}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="text-[#D6C4A5] hover:text-white transition-colors cursor-pointer"
                >
                  View All Categories
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care & Policies */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6C4A5] mb-4">
              Information
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C7D0CF]">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'about' })} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'contact' })} className="hover:text-white transition-colors cursor-pointer">
                  Contact Showroom
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'track-order' })} className="hover:text-white transition-colors cursor-pointer">
                  Track Your Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'policy', type: 'shipping' })} className="hover:text-white transition-colors cursor-pointer">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'policy', type: 'refund' })} className="hover:text-white transition-colors cursor-pointer">
                  Refund &amp; Returns
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'policy', type: 'privacy' })} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'policy', type: 'terms' })} className="hover:text-white transition-colors cursor-pointer">
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Showroom Contact */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.1em] uppercase text-[#D6C4A5] mb-4">
              Showroom &amp; Support
            </h3>
            <ul className="space-y-3 text-sm text-[#C7D0CF]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D6C4A5] shrink-0 mt-0.5" />
                <span>{settings.showroomAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D6C4A5] shrink-0" />
                <span className="tabular-nums">{settings.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D6C4A5] shrink-0" />
                <span className="break-all">{settings.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#D6C4A5] shrink-0 mt-0.5" />
                <span>{settings.showroomHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#C7D0CF]/80">
          <p>
            &copy; {new Date().getFullYear()} {settings.brandName}. All rights reserved. Prices in PKR.
          </p>
          <div className="flex items-center gap-5">
            <span>Cash on Delivery · Bank Transfer · Pakistan-Wide</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="text-[#D6C4A5] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Admin Console
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
