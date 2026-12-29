import ClipBadge from "@/components/ui/ClipBadge/ClipBadge";
import Shelf from "@/components/ui/Shelf/Shelf";

import { HOME_MESSAGES } from "../../constants/messages";
import { type HomeShelfItem } from "../../schemas/home";
import { chunkShelves } from "../../utils/chunkShelves";

interface TomatoBoxProps {
  month: number;
  stampCount: number;
  shelves: HomeShelfItem[];
}

const TomatoBox = ({ month, stampCount, shelves }: TomatoBoxProps) => {
  return (
    <>
      <ClipBadge
        label={HOME_MESSAGES.badgeLabel(month)}
        count={stampCount}
        className="mt-6.25 self-center"
      />
      <div className="mt-auto flex flex-col gap-7.5 pt-8">
        {chunkShelves(shelves).map((row, index) => (
          <Shelf
            key={row[0]?.id}
            listLabel={HOME_MESSAGES.shelfLabel(index + 1)}
            items={row.map(({ id, displayName }) => ({
              id,
              name: displayName,
            }))}
          />
        ))}
      </div>
    </>
  );
};

export default TomatoBox;
