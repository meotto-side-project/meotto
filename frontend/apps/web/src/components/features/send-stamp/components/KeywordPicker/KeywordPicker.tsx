import KeywordChip from "@/components/ui/KeywordChip/KeywordChip";

import { STAMP_KEYWORDS, type StampKeyword } from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";

const KEYWORDS_PER_ROW = STAMP_KEYWORDS.length / 2;

interface KeywordPickerProps {
  selected: readonly StampKeyword[];
  disabled: boolean;
  onToggle: (keyword: StampKeyword) => void;
}

const KeywordPicker = ({
  selected,
  disabled,
  onToggle,
}: KeywordPickerProps) => {
  const renderRow = (keywords: readonly StampKeyword[]) => (
    <div className="flex gap-2.5">
      {keywords.map((keyword) => (
        <KeywordChip
          key={keyword}
          label={keyword}
          selected={selected.includes(keyword)}
          disabled={disabled}
          onToggle={() => onToggle(keyword)}
        />
      ))}
    </div>
  );

  return (
    <section className="flex flex-col gap-7.5">
      <h2 className="text-button-l font-medium text-black">
        {SEND_STAMP_MESSAGES.keywordTitle}
      </h2>
      <div
        role="group"
        aria-label={SEND_STAMP_MESSAGES.keywordGroupLabel}
        className="-mx-6.75 flex flex-col gap-2.5 overflow-x-auto px-6.75 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max flex-col gap-2.5">
          {renderRow(STAMP_KEYWORDS.slice(0, KEYWORDS_PER_ROW))}
          {renderRow(STAMP_KEYWORDS.slice(KEYWORDS_PER_ROW))}
        </div>
      </div>
    </section>
  );
};

export default KeywordPicker;
