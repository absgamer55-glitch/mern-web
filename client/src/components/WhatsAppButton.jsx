import { useLocation } from 'react-router-dom';
import { useDelivery } from '../useDelivery.js';

// Floating WhatsApp chat button, bottom right. The number is set by the admin in Settings;
// until one is saved the button stays hidden.
export default function WhatsAppButton() {
  const { whatsapp } = useDelivery();
  const onProduct = useLocation().pathname.startsWith('/product/'); // sit above the mobile Buy now bar
  if (!whatsapp) return null;
  const text = encodeURIComponent(`Hi FD Scents, I need help. ${window.location.href}`);
  return (
    <a
      href={`https://wa.me/${whatsapp}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`wa-pulse fixed ${onProduct ? 'bottom-20 md:bottom-6' : 'bottom-4'} right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,.6)] transition hover:scale-110 sm:bottom-6 sm:right-6`}
    >
      <svg width="30" height="30" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3C9.4 3 4 8.38 4 15.02c0 2.12.55 4.19 1.6 6.01L4 29l8.14-1.56a12.03 12.03 0 0 0 3.9.65h.01C22.68 28.09 28 22.7 28 16.06 28 9.4 22.68 3 16.04 3Zm0 22.03h-.01c-1.2 0-2.37-.32-3.4-.93l-.24-.14-4.83.93.96-4.7-.16-.25a9.9 9.9 0 0 1-1.52-5.29c0-5.5 4.5-9.97 10.03-9.97 5.52 0 10 4.47 10 9.98 0 5.5-4.48 10.37-10.83 10.37Zm5.5-7.47c-.3-.15-1.78-.88-2.05-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.95 1.18-.18.2-.35.22-.65.08-.3-.15-1.27-.47-2.42-1.49a9.1 9.1 0 0 1-1.68-2.08c-.18-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.68-1.64-.93-2.25-.25-.58-.5-.5-.68-.51h-.58c-.2 0-.53.08-.8.38-.28.3-1.05 1.03-1.05 2.5 0 1.48 1.08 2.9 1.23 3.1.15.2 2.12 3.23 5.13 4.53.72.3 1.28.5 1.71.63.72.23 1.37.2 1.89.12.58-.09 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.13-.28-.2-.58-.35Z" />
      </svg>
    </a>
  );
}
