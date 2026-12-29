import { type ComponentProps } from "react";

import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import cn from "@/lib/helpers/cn";

interface LetterCardProps extends Omit<ComponentProps<"article">, "children"> {
  createdAt: string;
  label: string;
  name: string;
  keywords: readonly string[];
  message?: string | null;
  onNameClick?: () => void;
}

// 편지지처럼 메시지가 짧거나 없어도 줄 6개를 깔아 둔다(Figma 줄 간격 36px).
const LETTER_LINES =
  "w-full bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(var(--letter-line)_-_1px),var(--color-gray-200)_calc(var(--letter-line)_-_1px),var(--color-gray-200)_var(--letter-line))] bg-local [--letter-line:2.25rem] min-h-[calc(var(--letter-line)*6)]";

// createdAt은 오프셋 없는 LocalDateTime이라 날짜 부분만 잘라 시간대 변환을 피한다.
const formatDate = (createdAt: string) =>
  createdAt.slice(0, 10).replaceAll("-", ". ");

const LetterCard = ({
  createdAt,
  label,
  name,
  keywords,
  message,
  onNameClick,
  className,
  ...props
}: LetterCardProps) => {
  const person = (
    <>
      <TomatoSymbol aria-hidden="true" className="h-5 w-5.5" />
      <span className="text-button-l font-medium text-logo-red">{label}</span>
      <span className="text-h3 font-medium text-black">{name}</span>
    </>
  );

  return (
    <article
      className={cn(
        // 오른쪽 아래 모서리는 접힌 종이처럼 잘라 내고(Figma 75x40) 그 자리에 접힌 면을 얹는다.
        "relative flex h-120.25 w-full flex-col items-center gap-7.5 rounded-sm bg-white px-7.75 pt-11 [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_2.5rem),calc(100%_-_4.75rem)_100%,0_100%)]",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col items-center gap-5.5">
        <time className="text-caption text-gray-700">
          {formatDate(createdAt)}
        </time>
        {onNameClick ? (
          <button
            type="button"
            onClick={onNameClick}
            className="flex items-center gap-1"
          >
            {person}
          </button>
        ) : (
          <p className="flex items-center gap-1">{person}</p>
        )}
      </div>
      {keywords.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-1.25">
          {keywords.map((keyword) => (
            <li key={keyword}>
              <span className="flex h-9 items-center rounded-full bg-gray-50 px-3.25 text-label leading-5 font-medium whitespace-nowrap text-gray-800">
                {keyword}
              </span>
            </li>
          ))}
        </ul>
      )}
      {message ? (
        <p
          tabIndex={0}
          className={cn(
            LETTER_LINES,
            "max-h-57.75 overflow-y-auto text-body-s leading-(--letter-line) whitespace-pre-wrap text-gray-800",
          )}
        >
          {message}
        </p>
      ) : (
        <div
          aria-hidden="true"
          data-testid="letter-lines"
          className={LETTER_LINES}
        />
      )}
      <svg
        aria-hidden="true"
        viewBox="0 0 76 49"
        className="absolute right-0 bottom-0 h-12.25 w-19 fill-gray-50"
      >
        <path d="M8.944 7.394C9.997 2.492 14.599-.669 19.532.121L76 9.161 0 49 8.944 7.394Z" />
      </svg>
    </article>
  );
};

export default LetterCard;
