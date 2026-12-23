import { type ComponentProps } from "react";

import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import cn from "@/lib/helpers/cn";

import { HOME_LETTER_MESSAGES } from "../../constants/messages";
import { type NewLetter } from "../../schemas/home";

interface LetterCardProps extends Omit<ComponentProps<"article">, "children"> {
  letter: NewLetter;
  onSenderClick: (senderId: number) => void;
}

// createdAt은 오프셋 없는 LocalDateTime이라 날짜 부분만 잘라 시간대 변환을 피한다.
const formatDate = (createdAt: string) =>
  createdAt.slice(0, 10).replaceAll("-", ". ");

const LetterCard = ({
  letter,
  onSenderClick,
  className,
  ...props
}: LetterCardProps) => {
  const { senderId, displayName } = letter;
  const sender = displayName ? (
    <>
      <TomatoSymbol aria-hidden="true" className="h-5 w-5.5" />
      <span className="text-button-l font-medium text-logo-red">
        {HOME_LETTER_MESSAGES.from}
      </span>
      <span className="text-h3 font-medium text-black">{displayName}</span>
    </>
  ) : null;

  return (
    <article
      className={cn(
        "flex h-120.25 w-full flex-col items-center gap-7.5 rounded-sm bg-white px-7.75 pt-11",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col items-center gap-5.5">
        <time className="text-caption text-gray-700">
          {formatDate(letter.createdAt)}
        </time>
        {sender &&
          (senderId === null ? (
            <p className="flex items-center gap-1">{sender}</p>
          ) : (
            <button
              type="button"
              onClick={() => onSenderClick(senderId)}
              className="flex items-center gap-1"
            >
              {sender}
            </button>
          ))}
      </div>
      {letter.keywords.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-1.25">
          {letter.keywords.map((keyword) => (
            <li key={keyword}>
              <span className="flex h-9 items-center rounded-full bg-gray-50 px-3.25 text-label leading-5 font-medium whitespace-nowrap text-gray-800">
                {keyword}
              </span>
            </li>
          ))}
        </ul>
      )}
      {letter.message && (
        <p
          tabIndex={0}
          className="max-h-57.75 w-full overflow-y-auto bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(var(--letter-line)_-_1px),var(--color-gray-200)_calc(var(--letter-line)_-_1px),var(--color-gray-200)_var(--letter-line))] bg-local text-body-s leading-(--letter-line) whitespace-pre-wrap text-gray-800 [--letter-line:2.25rem]"
        >
          {letter.message}
        </p>
      )}
    </article>
  );
};

export default LetterCard;
