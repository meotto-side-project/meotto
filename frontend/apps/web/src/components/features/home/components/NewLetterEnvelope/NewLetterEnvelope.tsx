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
    <div className="mt-auto flex flex-col items-center gap-6">
      <Envelope
        aria-label={HOME_MESSAGES.openLetters}
        onClick={onOpen}
        badge={<NewBadge count={newLetterCount} />}
      />
      <p className="rounded-sm bg-white/20 px-3.75 py-1.75 text-body-m text-white">
        {HOME_MESSAGES.envelopeHint}
      </p>
    </div>
  );
};

export default NewLetterEnvelope;
