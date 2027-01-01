import { MessageCircle } from 'lucide-react';
import type { Product } from '../types.ts';
import { buildWhatsAppUrl } from '../lib/format.ts';

interface WhatsAppFloatProps {
  whatsappNumber: string;
  activeProduct?: Product | null;
}

export function WhatsAppFloat({ whatsappNumber, activeProduct }: WhatsAppFloatProps) {
  const href = buildWhatsAppUrl(whatsappNumber, { product: activeProduct || undefined });

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={activeProduct ? `Ask about ${activeProduct.name} on WhatsApp` : 'Chat with Azan Traders on WhatsApp'}
      className="fixed bottom-5 right-5 z-30 h-12 px-4 bg-[#172D29] text-white border border-[#D6C4A5]/50 shadow-lg hover:bg-[#263C4A] transition-colors flex items-center gap-2.5 text-xs font-medium tracking-[0.04em]"
    >
      <MessageCircle className="w-4 h-4 text-[#D6C4A5] stroke-[1.8]" />
      <span className="hidden sm:inline">WhatsApp Inquiry</span>
    </a>
  );
}
