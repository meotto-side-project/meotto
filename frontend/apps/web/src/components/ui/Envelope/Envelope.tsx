import Image from "next/image";
import { type ComponentProps, type ReactNode } from "react";

import cn from "@/lib/helpers/cn";

interface EnvelopeProps extends ComponentProps<"button"> {
  badge?: ReactNode;
}

const sheetClasses =
  "absolute h-[81.3%] w-[72%] rounded-sm border-5 border-white bg-white shadow-[0_0_5px_rgb(0_0_0/0.15)]";

const Envelope = ({
  badge,
  type = "button",
  className,
  ...props
}: EnvelopeProps) => {
  return (
    <button
      type={type}
      className={cn("relative block aspect-7/8 w-full max-w-87.5", className)}
      {...props}
    >
      <Image
        src="/images/envelope/envelope-back.svg"
        width={306}
        height={284}
        alt=""
        aria-hidden="true"
        className="absolute top-[26.2%] left-[5.8%] h-auto w-[87.6%]"
      />
      <span
        aria-hidden="true"
        className="absolute top-[48.9%] left-[5.8%] h-px w-[87.6%] bg-white/50"
      />
      <span
        aria-hidden="true"
        className={cn(sheetClasses, "top-[9.6%] left-[14%] rotate-[6.5deg]")}
      />
      <span
        aria-hidden="true"
        className={cn(sheetClasses, "top-[9.6%] left-[14%] -rotate-[6.7deg]")}
      />
      <span
        aria-hidden="true"
        className={cn(sheetClasses, "top-[9.6%] left-[14%]")}
      />
      <span
        aria-hidden="true"
        className="absolute top-[27.1%] left-[28.4%] block aspect-165/137 w-[47.3%]"
      >
        <Image
          src="/images/envelope/letter-tomato-body.svg"
          width={147}
          height={137}
          alt=""
          className="absolute top-0 left-0 h-auto w-[89.1%]"
        />
        <Image
          src="/images/envelope/letter-tomato-leaf.svg"
          width={122}
          height={95}
          alt=""
          className="absolute top-[2%] left-[26.3%] h-auto w-[73.7%] mix-blend-multiply"
        />
      </span>
      <span
        aria-hidden="true"
        className="absolute top-[48.9%] left-[5.8%] block aspect-306/193 w-[87.7%]"
      >
        <span className="absolute inset-0 backdrop-blur-md [mask-image:url(/images/envelope/envelope-front-mask.svg)] [mask-size:100%_100%]" />
        <Image
          src="/images/envelope/envelope-front.svg"
          width={307}
          height={193}
          alt=""
          className="absolute inset-0 size-full"
        />
        <svg
          viewBox="0 0 306.512 192.982"
          preserveAspectRatio="none"
          fill="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path
            d="M0.976 0.5L153.491 90.8L306.007 0.5"
            strokeLinejoin="round"
            className="stroke-white/50"
          />
        </svg>
      </span>
      {badge && (
        <span className="absolute top-[9.8%] right-[6.7%] block">{badge}</span>
      )}
    </button>
  );
};

export default Envelope;
