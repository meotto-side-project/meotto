import ClipBadge from "@/components/ui/ClipBadge/ClipBadge";
import Logo from "@/components/ui/Logo/Logo";
import Shelf from "@/components/ui/Shelf/Shelf";

import { guestBadgeLabel } from "../../constants/guestMessages";
import { HOME_MESSAGES } from "../../constants/messages";
import type { HomeGuestResponse } from "../../schemas/home";
import { chunkShelves } from "../../utils/chunkShelves";
import GuestHomeCreateBoardButton from "../GuestHomeCreateBoardButton/GuestHomeCreateBoardButton";

interface GuestHomeScreenProps {
  home: HomeGuestResponse;
}

const GuestHomeScreen = ({ home }: GuestHomeScreenProps) => {
  const { receiverNickname, month, stampCount, shelves } = home;

  return (
    <main className="flex min-h-dvh flex-col bg-gray-50 px-6.75 pt-[calc(env(safe-area-inset-top)+var(--spacing)*14)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*44)]">
      <h1 className="sr-only">{HOME_MESSAGES.title}</h1>
      <header className="flex flex-col items-center gap-1.75">
        <p className="text-body-m text-black">{HOME_MESSAGES.tagline}</p>
        <Logo className="w-52 text-gray-800" />
      </header>
      <ClipBadge
        label={guestBadgeLabel(receiverNickname, month)}
        count={stampCount}
        className="mt-6.25 self-center"
      />
      {shelves.length === 0 ? (
        <div className="mt-auto flex flex-col items-center gap-6.25 pt-10">
          <p className="text-body-m text-gray-800">{HOME_MESSAGES.emptyBox}</p>
          <Shelf items={[]} />
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-7.5">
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
      )}
      <div className="fixed inset-x-0 bottom-0 bg-linear-to-b from-gray-50/0 to-gray-50 px-6.5 pt-10 pb-[max(env(safe-area-inset-bottom),calc(var(--spacing)*10))]">
        <div className="mx-auto w-full max-w-87.25">
          <GuestHomeCreateBoardButton />
        </div>
      </div>
    </main>
  );
};

export default GuestHomeScreen;
