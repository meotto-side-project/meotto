import ClipBadge from "@/components/ui/ClipBadge/ClipBadge";
import Shelf from "@/components/ui/Shelf/Shelf";

import { HOME_MESSAGES } from "../../constants/messages";

interface EmptyTomatoBoxProps {
  month: number;
}

const EmptyTomatoBox = ({ month }: EmptyTomatoBoxProps) => {
  return (
    <>
      <ClipBadge
        label={HOME_MESSAGES.badgeLabel(month)}
        count={0}
        className="mt-6.25 self-center"
      />
      <div className="mt-auto flex flex-col items-center gap-6.25 pt-10">
        <p className="text-body-m text-gray-800">{HOME_MESSAGES.emptyBox}</p>
        <Shelf items={[]} />
      </div>
    </>
  );
};

export default EmptyTomatoBox;
