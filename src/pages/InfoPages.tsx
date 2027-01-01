import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { AppRoute, StoreSettings } from '../types.ts';
import { buildWhatsAppUrl, formatPkr } from '../lib/format.ts';
import { SafeImage } from '../components/SafeImage.tsx';

export function AboutPage({ settings, onNavigate }: { settings: StoreSettings; onNavigate: (r: AppRoute) => void }) {
  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#52605C]">About {settings.brandName}</p>
          <h1 className="mt-3 font-display text-4xl sm:text-[48px] leading-[1.1] font-semibold text-[#172D29]">
            {settings.tagline}
          </h1>
          {settings.urduTagline && (
            <p dir="rtl" lang="ur" className="mt-2 font-urdu text-2xl text-[#263C4A]">
              {settings.urduTagline}
            </p>
          )}
          <p className="mt-5 text-[15px] leading-relaxed text-[#52605C]">
            {settings.aboutStory}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="h-11 px-6 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[#263C4A] cursor-pointer"
            >
              Browse Showroom
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'contact' })}
              className="h-11 px-6 border border-[#172D29]/30 text-[#172D29] text-xs font-semibold uppercase tracking-[0.06em] hover:border-[#172D29] cursor-pointer"
            >
              Visit or Contact Us
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 min-h-[320px] bg-[#ECE8DF] overflow-hidden">
          <SafeImage src={settings.secondaryBannerImage} alt="Azan Traders Showroom" className="w-full h-full object-cover" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[#C7D0CF]/70">
        <div>
          <h2 className="font-display text-xl text-[#172D29]">Architectural Selection</h2>
          <p className="mt-2 text-sm text-[#52605C] leading-relaxed">
            Every commode, vanity, basin, mixer, and porcelain slab is curated to work together in cohesive tonal finishes.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl text-[#172D29]">Fragile-First Logistics</h2>
          <p className="mt-2 text-sm text-[#52605C] leading-relaxed">
            Sanitary ware ships with protective cushioning and city-specific freight handling across Pakistan.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl text-[#172D29]">Project &amp; Homeowner Support</h2>
          <p className="mt-2 text-sm text-[#52605C] leading-relaxed">
            Direct assistance on rough-in dimensions, concealed cistern matching, and bulk quotations via WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage({ settings }: { settings: StoreSettings }) {
  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="pb-6 border-b border-[#C7D0CF]/70">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#52605C]">Showroom Enquiries</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl text-[#172D29]">Contact {settings.brandName}</h1>
        <p className="mt-2 text-sm text-[#52605C]">
          All contact details below are editable anytime from the Admin Console under Store Settings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#C7D0CF]/70 p-7 space-y-5">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs uppercase tracking-[0.08em] text-[#52605C]">Showroom Address</h2>
              <p className="mt-1 text-sm text-[#172D29]">{settings.showroomAddress}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs uppercase tracking-[0.08em] text-[#52605C]">Telephone</h2>
              <p className="mt-1 text-sm text-[#172D29] tabular-nums">{settings.phone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs uppercase tracking-[0.08em] text-[#52605C]">Email</h2>
              <p className="mt-1 text-sm text-[#172D29] break-all">{settings.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#172D29] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs uppercase tracking-[0.08em] text-[#52605C]">Opening Hours</h2>
              <p className="mt-1 text-sm text-[#172D29]">{settings.showroomHours}</p>
            </div>
          </div>
        </div>

        <div className="bg-[#172D29] text-white p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-[#D6C4A5]">Direct Showroom Desk</p>
            <h2 className="mt-3 font-display text-2xl text-white">Speak With Our Team on WhatsApp</h2>
            <p className="mt-3 text-sm text-[#C7D0CF] leading-relaxed">
              Send floor plans, ask for tile square-meter calculations, check live showroom stock, or coordinate fragile delivery schedules anywhere in Pakistan.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(settings.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 h-12 px-6 bg-[#D6C4A5] text-[#172D29] text-xs font-semibold tracking-[0.08em] uppercase hover:bg-white transition-colors inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Open WhatsApp Chat</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({
  type,
  settings,
}: {
  type: 'privacy' | 'shipping' | 'terms' | 'refund';
  settings: StoreSettings;
}) {
  const content: Record<typeof type, { title: string; sections: Array<{ heading: string; body: string }> }> = {
    shipping: {
      title: 'Shipping & Fragile Handling Policy',
      sections: [
        {
          heading: 'Pakistan-Wide Dispatch',
          body: `${settings.brandName} arranges nationwide delivery across major cities and towns in Pakistan. Standard delivery is complimentary on qualifying orders above ${formatPkr(settings.freeDeliveryThresholdPkr)}.`,
        },
        {
          heading: 'Fragile Sanitary Ware Protection',
          body: 'Ceramic commodes, wash basins, freestanding bathtubs, vanity tops, and porcelain tiles are packed with protective foam and/or crating. City-specific fragile handling surcharges are displayed transparently at checkout prior to confirming your order.',
        },
        {
          heading: 'Inspection Upon Arrival',
          body: 'Please inspect exterior crates and ceramic surfaces upon delivery before signing the courier receipt. Report any transit damage immediately via WhatsApp with photographs so our team can assist promptly.',
        },
      ],
    },
    refund: {
      title: 'Refund & Return Policy',
      sections: [
        {
          heading: 'Eligibility',
          body: 'Unused, uninstalled items in original packaging with unbroken seals may be requested for return or exchange within 7 days of delivery. Custom-cut tiles, installed plumbing items, and clearance lots are non-returnable unless defective.',
        },
        {
          heading: 'Transit Damage',
          body: 'If a fragile ceramic or brassware item arrives damaged in transit, notify us within 24 hours of receipt with clear unboxing photos and your order number.',
        },
        {
          heading: 'Refund Processing',
          body: 'Verified refunds are issued via bank transfer within 7–10 business days after the returned item passes showroom inspection.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Information We Collect',
          body: 'We collect only the contact and delivery details required to fulfill your order: name, phone number, province, city, street address, and optional email address.',
        },
        {
          heading: 'Data Protection',
          body: 'Customer account passwords are protected with salted cryptographic hashing. We never sell or distribute customer contact information to third parties.',
        },
        {
          heading: 'Order Lookup Security',
          body: 'Public order tracking requires both your unique order reference number and matching phone digits so unauthorized parties cannot view your order status.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      sections: [
        {
          heading: 'Pricing & Currency',
          body: 'All catalog prices are displayed in Pakistani Rupees (PKR). Demo items clearly marked in the catalog represent sample showroom entries until replaced by final live inventory.',
        },
        {
          heading: 'Order Verification',
          body: 'Cash on Delivery and Bank Transfer orders are confirmed after showroom stock and payment verification. Online card gateways activate only once live merchant keys are configured by the store owner.',
        },
        {
          heading: 'Dimensions & Finishes',
          body: 'Slight shade variation is natural across ceramic firing batches and porcelain stone slabs. Always confirm rough-in measurements before site tiling.',
        },
      ],
    },
  };

  const doc = content[type];
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[#52605C]">{settings.brandName} · Policies</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl text-[#172D29]">{doc.title}</h1>
      <div className="mt-8 space-y-7 divide-y divide-[#C7D0CF]/60">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="pt-6 first:pt-0">
            <h2 className="font-display text-xl text-[#172D29]">{sec.heading}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#52605C]">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
