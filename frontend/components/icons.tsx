import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Scale = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3v16" />
    <path d="M8 21h8" />
    <path d="M4.5 6.5h15" />
    <path d="M4.5 6.5 2 12.4a2.6 2.6 0 0 0 5 0Z" />
    <path d="m19.5 6.5 2.5 5.9a2.6 2.6 0 0 1-5 0Z" />
  </Icon>
);

export const Folders = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 8a2 2 0 0 1 2-2h3.6a2 2 0 0 1 1.6.8l1 1.4H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    <path d="M3 11.5h18" />
  </Icon>
);

export const Activity = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 12h3.5l2 7L13 4.5l2.2 7.5H21" />
  </Icon>
);

export const FileText = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2.5V8h5.5" />
    <path d="M8.5 13h7M8.5 17h5" />
  </Icon>
);

export const Mail = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 6.5 8.5 6 8.5-6" />
  </Icon>
);

export const Clock = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 8v4.5l3 1.8" />
  </Icon>
);

export const Users = (p: IconProps) => (
  <Icon {...p}>
    <path d="M16.5 20v-1.8a4 4 0 0 0-4-4h-5a4 4 0 0 0-4 4V20" />
    <circle cx="10" cy="7.5" r="3.5" />
    <path d="M21 20v-1.8a4 4 0 0 0-3-3.8M15.5 4.2a3.5 3.5 0 0 1 0 6.6" />
  </Icon>
);

export const Sparkles = (p: IconProps) => (
  <Icon {...p}>
    <path d="M11 3.5 12.7 8l4.5 1.7-4.5 1.7L11 16l-1.7-4.6L4.8 9.7 9.3 8Z" />
    <path d="m18.5 15.5.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" />
  </Icon>
);

export const Search = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.6-3.6" />
  </Icon>
);

export const Plus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5.5v13M5.5 12h13" />
  </Icon>
);

export const ArrowLeft = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 12H5" />
    <path d="m11.5 18.5-6.5-6.5 6.5-6.5" />
  </Icon>
);

export const ChevronRight = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9.5 6 6 6-6 6" />
  </Icon>
);

export const Upload = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 15.5V4" />
    <path d="m7 8.5 5-5 5 5" />
    <path d="M4.5 19.5h15" />
  </Icon>
);

export const Check = (p: IconProps) => (
  <Icon {...p}>
    <path d="m4.5 12.5 4.8 4.8L19.5 7" />
  </Icon>
);

export const X = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const Menu = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);

export const LogOut = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.5 20.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h4" />
    <path d="m15.5 16.5 4.5-4.5-4.5-4.5" />
    <path d="M20 12H9.5" />
  </Icon>
);

export const Refresh = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20.5 12a8.5 8.5 0 1 1-2.4-6" />
    <path d="M20.5 3.5V9h-5.5" />
  </Icon>
);

export const Copy = (p: IconProps) => (
  <Icon {...p}>
    <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
    <path d="M14.5 5.5V4.5a2 2 0 0 0-2-2H4.5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1" />
  </Icon>
);

export const AlertTriangle = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10.3 4.2 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9.5v4.5M12 17.5h.01" />
  </Icon>
);

export const Info = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5M12 8h.01" />
  </Icon>
);

export const CircleCheck = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m8.4 12.3 2.4 2.4 4.8-5" />
  </Icon>
);

export const Calendar = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M16 3v4M8 3v4M3.5 10h17" />
  </Icon>
);

export const Shield = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21.5s7.5-3.6 7.5-9.5V5.6L12 2.8 4.5 5.6v6.4c0 5.9 7.5 9.5 7.5 9.5Z" />
    <path d="m9 11.8 2.1 2.1 4-4.2" />
  </Icon>
);

export const Book = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 19.2A2.2 2.2 0 0 1 6.2 17H20" />
    <path d="M6.2 2.5H20v19H6.2A2.2 2.2 0 0 1 4 19.3V4.7a2.2 2.2 0 0 1 2.2-2.2Z" />
  </Icon>
);

export const Inbox = (p: IconProps) => (
  <Icon {...p}>
    <path d="M21.5 12h-5.2l-1.6 2.6H9.3L7.7 12H2.5" />
    <path d="M5.6 5.2 2.5 12v5.5a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V12l-3.1-6.8A2 2 0 0 0 16.6 4H7.4a2 2 0 0 0-1.8 1.2Z" />
  </Icon>
);

export const Send = (p: IconProps) => (
  <Icon {...p}>
    <path d="m21 3-8.4 18-2.2-7.4L3 11.4Z" />
    <path d="M21 3 10.4 13.6" />
  </Icon>
);

export const Eye = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
