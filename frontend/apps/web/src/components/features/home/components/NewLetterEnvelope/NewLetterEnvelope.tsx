import Envelope from "@/components/ui/Envelope/Envelope";
import NewBadge from "@/components/ui/NewBadge/NewBadge";

import { HOME_MESSAGES } from "../../constants/messages";

interface NewLetterEnvelopeProps {
  newLetterCount: number;
  onOpen: () => void;
}

const NewLetterEnvelope = ({
  newLetterCount,
  onOpen,
}: NewLetterEnvelopeProps) => {
  return (
    <div className="mt-auto flex flex-col items-center gap-2.75">
      <div className="-mx-5 flex w-[calc(100%+2.5rem)] justify-center">
        <Envelope
          aria-label={HOME_MESSAGES.openLetters}
          onClick={onOpen}
          badge={<NewBadge count={newLetterCount} />}
        />
      </div>
      <p className="rounded-sm bg-white/20 px-3.75 py-1.75 text-center text-body-m text-balance break-keep text-white">
        {HOME_MESSAGES.envelopeHint}
      </p>
    </div>
  );
};

export default NewLetterEnvelope;
