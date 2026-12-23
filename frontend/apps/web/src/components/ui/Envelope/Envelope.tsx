import { type ComponentProps, type ReactNode } from "react";

import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import cn from "@/lib/helpers/cn";

interface EnvelopeProps extends ComponentProps<"button"> {
  badge?: ReactNode;
}

const sheetClasses =
  "absolute left-18.75 top-9 h-81.25 w-63 rounded-sm border-5 border-white bg-white shadow-modal";

const Envelope = ({
  badge,
  type = "button",
  className,
  ...props
}: EnvelopeProps) => {
  return (
    <button
      type={type}
      className={cn("relative block h-100 w-87.5 shrink-0", className)}
      {...props}
    >
      <span aria-hidden="true" className={cn(sheetClasses, "rotate-6")} />
      <span aria-hidden="true" className={cn(sheetClasses, "-rotate-6")} />
      <span aria-hidden="true" className={sheetClasses} />
      <TomatoSymbol
        title="토마토"
        aria-hidden="true"
        className="absolute top-27 left-1/2 w-37 -translate-x-1/2"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 306 193"
        className="absolute bottom-0 left-5.75 w-76.5"
      >
        <rect
          y="40"
          width="306"
          height="153"
          rx="20"
          className="fill-gray-100/90"
        />
        <path d="M0 40L153 150L0 190Z" className="fill-white/60" />
        <path d="M306 40L153 150L306 190Z" className="fill-white/60" />
        <path
          d="M2 42L153 150L304 42"
          fill="none"
          strokeDasharray="6 5"
          className="stroke-gray-300"
        />
      </svg>
      {badge && <span className="absolute top-24 right-0 block">{badge}</span>}
    </button>
  );
};

export default Envelope;
