"use client";

/**
 * Crisp inline SVG brand marks for Indonesian payment channels (QRIS, 9 VA banks, 5 E-Wallets).
 * Zero external hotlink failures, razor-sharp on retina, instant load.
 */
export function PaymentBrandLogo({
  code,
  className = "h-7 w-14",
}: {
  code: string;
  className?: string;
}) {
  const key = code.toUpperCase().replace(/^(VA_|EWALLET_)/, "");

  switch (key) {
    case "QRIS":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="QRIS">
          <rect width="84" height="32" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />
          {/* Mini QR mark */}
          <rect x="8" y="8" width="6" height="6" rx="1" fill="#0F172A" />
          <rect x="9.5" y="9.5" width="3" height="3" fill="#FFFFFF" />
          <rect x="16" y="8" width="6" height="6" rx="1" fill="#0F172A" />
          <rect x="17.5" y="9.5" width="3" height="3" fill="#FFFFFF" />
          <rect x="8" y="16" width="6" height="6" rx="1" fill="#0F172A" />
          <rect x="9.5" y="17.5" width="3" height="3" fill="#FFFFFF" />
          <rect x="16" y="16" width="2.5" height="2.5" fill="#DC2626" />
          <rect x="19.5" y="19.5" width="2.5" height="2.5" fill="#0F172A" />
          <text
            x="27"
            y="20.5"
            fill="#0F172A"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="13.5"
            fontWeight="800"
            letterSpacing="0.5"
          >
            QRIS
          </text>
        </svg>
      );

    case "BCA":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="BCA">
          <rect width="84" height="32" rx="6" fill="#003D79" />
          <text
            x="42"
            y="21"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="14.5"
            fontWeight="800"
            fontStyle="italic"
            letterSpacing="1"
          >
            BCA
          </text>
        </svg>
      );

    case "BSI":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="BSI">
          <rect width="84" height="32" rx="6" fill="#00A39D" />
          <circle cx="62" cy="10" r="3" fill="#F8AD3C" />
          <text
            x="38"
            y="21.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="15"
            fontWeight="800"
            letterSpacing="1"
          >
            BSI
          </text>
        </svg>
      );

    case "PERMATA":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="PermataBank">
          <rect width="84" height="32" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />
          <polygon points="13,16 18,10 23,16 18,22" fill="#00A859" />
          <polygon points="18,10 23,16 18,16" fill="#00529B" />
          <text
            x="27"
            y="19.5"
            fill="#0F172A"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="10.5"
            fontWeight="700"
          >
            Permata
          </text>
        </svg>
      );

    case "MANDIRI":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="Mandiri">
          <rect width="84" height="32" rx="6" fill="#003D79" />
          <path d="M12 10 C28 5, 56 5, 72 10" stroke="#FFB700" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <text
            x="42"
            y="22.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11.5"
            fontWeight="700"
            letterSpacing="0.3"
          >
            mandiri
          </text>
        </svg>
      );

    case "BNI":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="BNI">
          <rect width="84" height="32" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />
          <rect x="0" y="27" width="84" height="5" rx="0" fill="#F15A23" />
          <text
            x="42"
            y="20.5"
            textAnchor="middle"
            fill="#005E6A"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="15"
            fontWeight="900"
            letterSpacing="1"
          >
            BNI
          </text>
        </svg>
      );

    case "MAYBANK":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="Maybank">
          <rect width="84" height="32" rx="6" fill="#FFC800" />
          <text
            x="42"
            y="20"
            textAnchor="middle"
            fill="#111827"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="-0.2"
          >
            Maybank
          </text>
        </svg>
      );

    case "BRI":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="BRI">
          <rect width="84" height="32" rx="6" fill="#00529C" />
          <text
            x="42"
            y="21"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="14.5"
            fontWeight="900"
            letterSpacing="1.2"
          >
            BRI
          </text>
        </svg>
      );

    case "CIMB":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="CIMB Niaga">
          <rect width="84" height="32" rx="6" fill="#780000" />
          <text
            x="42"
            y="16.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11"
            fontWeight="800"
            letterSpacing="0.8"
          >
            CIMB
          </text>
          <text
            x="42"
            y="25.5"
            textAnchor="middle"
            fill="#FCA5A5"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="7.5"
            fontWeight="700"
            letterSpacing="1.2"
          >
            NIAGA
          </text>
        </svg>
      );

    case "ATM_BERSAMA":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="ATM Bersama">
          <rect width="84" height="32" rx="6" fill="#0B3B8C" />
          <text
            x="42"
            y="15.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="9.5"
            fontWeight="800"
            letterSpacing="0.6"
          >
            ATM
          </text>
          <text
            x="42"
            y="24.5"
            textAnchor="middle"
            fill="#FACC15"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="7.5"
            fontWeight="700"
            letterSpacing="0.5"
          >
            BERSAMA
          </text>
        </svg>
      );

    case "DANA":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="DANA">
          <rect width="84" height="32" rx="6" fill="#118EEA" />
          <circle cx="17" cy="16" r="6" fill="#FFFFFF" />
          <path d="M13.5 16.2 C15.2 14.5, 18.8 14.5, 20.5 16.2" stroke="#118EEA" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <text
            x="28"
            y="20.5"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="13"
            fontWeight="800"
            letterSpacing="0.4"
          >
            DANA
          </text>
        </svg>
      );

    case "GOPAY":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="GoPay">
          <rect width="84" height="32" rx="6" fill="#00AED6" />
          <circle cx="17" cy="16" r="5.5" fill="#FFFFFF" />
          <circle cx="17" cy="16" r="2.2" fill="#00AED6" />
          <text
            x="27"
            y="20.5"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="12.5"
            fontWeight="800"
          >
            gopay
          </text>
        </svg>
      );

    case "SHOPEE":
    case "SHOPEEPAY":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="ShopeePay">
          <rect width="84" height="32" rx="6" fill="#EE4D2D" />
          <text
            x="42"
            y="19.8"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="10.5"
            fontWeight="800"
            letterSpacing="-0.2"
          >
            ShopeePay
          </text>
        </svg>
      );

    case "LINKAJA":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="LinkAja">
          <rect width="84" height="32" rx="6" fill="#E82529" />
          <text
            x="42"
            y="20"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="-0.1"
          >
            LinkAja
          </text>
        </svg>
      );

    case "OVO":
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label="OVO">
          <rect width="84" height="32" rx="6" fill="#4C3494" />
          <text
            x="42"
            y="21.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="15.5"
            fontWeight="900"
            letterSpacing="1.5"
          >
            OVO
          </text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 84 32" className={className} aria-label={key}>
          <rect width="84" height="32" rx="6" fill="#F1F5F9" stroke="#CBD5E1" />
          <text
            x="42"
            y="20"
            textAnchor="middle"
            fill="#334155"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="10"
            fontWeight="700"
          >
            {key.slice(0, 8)}
          </text>
        </svg>
      );
  }
}
