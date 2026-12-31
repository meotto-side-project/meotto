"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, useEffect, useRef, useState } from "react";

import Button from "@/components/ui/Button/Button";
import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import LetterCard from "@/components/ui/LetterCard/LetterCard";
import { isSessionEnded } from "@/lib/api/ApiError";
import cn from "@/lib/helpers/cn";

import { HOME_LETTER_MESSAGES } from "../../constants/messages";
import { HOME_ROUTES } from "../../constants/routes";
import { useNewLettersQuery } from "../../queries/useNewLettersQuery";
import { useReadNewLettersMutation } from "../../queries/useReadNewLettersMutation";
import { type NewLetter } from "../../schemas/home";

interface NewLettersCarouselProps {
  initialLetters: readonly NewLetter[];
}

// 읽음 처리 후 목록이 다시 조회돼도 보던 카드가 사라지지 않도록 처음 받은 목록으로 고정해서 쓴다.
const NewLettersCarousel = ({ initialLetters }: NewLettersCarouselProps) => {
  const [letters] = useState(initialLetters);
  const [viewedIds, setViewedIds] = useState<ReadonlySet<number>>(
    () => new Set(initialLetters.slice(0, 1).map((letter) => letter.id)),
  );
  const [readIds, setReadIds] = useState<ReadonlySet<number>>(new Set());
  const router = useRouter();
  const readLetters = useReadNewLettersMutation();
  const trackRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    const center = track.scrollLeft + track.clientWidth / 2;
    let nearest = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;
    Array.from(track.children).forEach((child, i) => {
      if (!(child instanceof HTMLElement)) {
        return;
      }
      const distance = Math.abs(
        child.offsetLeft + child.offsetWidth / 2 - center,
      );
      if (distance < nearestDistance) {
        nearest = i;
        nearestDistance = distance;
      }
    });
    indexRef.current = nearest;
    setIndex(nearest);
    const viewed = letters[nearest];
    if (viewed) {
      setViewedIds((prev) =>
        prev.has(viewed.id) ? prev : new Set(prev).add(viewed.id),
      );
    }
  };

  const handleConfirm = () => {
    const current = letters[index];
    if (!current) {
      return;
    }
    const confirmedIndex = index;
    const nextIndex = index + 1;
    const ids = letters
      .map((letter) => letter.id)
      .filter(
        (id) => (id === current.id || viewedIds.has(id)) && !readIds.has(id),
      );
    readLetters.mutate(
      { ids },
      {
        onSuccess: () => {
          setReadIds((prev) => new Set([...prev, ...ids]));
          const next = trackRef.current?.children[nextIndex];
          if (next instanceof HTMLElement) {
            // 요청 중에 다른 카드로 넘겼다면 위치를 그대로 둔다.
            if (indexRef.current !== confirmedIndex) {
              return;
            }
            next.scrollIntoView({
              behavior: "smooth",
              block: "nearest",
              inline: "center",
            });
            return;
          }
          router.replace(HOME_ROUTES.home);
        },
      },
    );
  };

  return (
    <>
      <div
        role="img"
        aria-label={HOME_LETTER_MESSAGES.page(index + 1, letters.length)}
        className="mt-5 flex items-center justify-center gap-2 self-center px-3 py-2"
      >
        {letters.map((letter, i) => (
          <span
            key={letter.id}
            aria-hidden="true"
            data-current={i === index}
            className={cn(
              "size-2 rounded-lg bg-black",
              i === index ? "opacity-100" : "opacity-20",
            )}
          />
        ))}
      </div>
      <ul
        ref={trackRef}
        aria-label={HOME_LETTER_MESSAGES.carouselLabel}
        tabIndex={0}
        onScroll={handleScroll}
        className="mt-5 flex snap-x snap-mandatory gap-4.25 overflow-x-auto px-[calc((100%-var(--letter-card-width))/2)] [--letter-card-width:20.3125rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {letters.map(({ id, senderId, displayName, ...letter }) => (
          <li key={id} className="w-(--letter-card-width) shrink-0 snap-center">
            <LetterCard
              createdAt={letter.createdAt}
              keywords={letter.keywords}
              message={letter.message}
              label={HOME_LETTER_MESSAGES.from}
              name={displayName ?? HOME_LETTER_MESSAGES.anonymousSender}
              onNameClick={
                senderId === null
                  ? undefined
                  : () => router.push(HOME_ROUTES.friendBoard(senderId))
              }
            />
          </li>
        ))}
      </ul>
      <div className="mt-auto px-6.75 pt-6">
        {readLetters.isError && (
          <p role="alert" className="mb-3 text-center text-body-s text-danger">
            {HOME_LETTER_MESSAGES.readFailed}
          </p>
        )}
        <Button
          size="l"
          disabled={readLetters.isPending}
          onClick={handleConfirm}
        >
          {HOME_LETTER_MESSAGES.confirm}
        </Button>
      </div>
    </>
  );
};

const NewLettersScreen = ({
  className,
  ...props
}: Omit<ComponentProps<"main">, "children">) => {
  const router = useRouter();
  const letters = useNewLettersQuery();
  // 이번 진입에서 새로 받은 목록으로 한 번만 고정한다. 캐시에 남은 오래된 목록으로 시작하지 않고,
  // 읽음 처리 뒤 다시 조회된 결과(빈 목록 포함)로 진행 중인 캐러셀이 바뀌지도 않는다.
  const [snapshot, setSnapshot] = useState<readonly NewLetter[] | null>(null);
  if (snapshot === null && letters.isSuccess && letters.isFetchedAfterMount) {
    setSnapshot(letters.data);
  }

  const isEmpty = snapshot?.length === 0;

  useEffect(() => {
    if (isEmpty) {
      router.replace(HOME_ROUTES.home);
    }
  }, [isEmpty, router]);

  const sessionEnded = letters.isError && isSessionEnded(letters.error);

  const renderBody = () => {
    if (snapshot === null) {
      if (!letters.isError) {
        return (
          <p
            role="status"
            className="mt-8 text-center text-body-m text-gray-500"
          >
            {HOME_LETTER_MESSAGES.loading}
          </p>
        );
      }
      return (
        !sessionEnded && (
          <div className="mt-8 flex flex-col items-center gap-6 px-6.75">
            <p role="alert" className="text-body-m text-black">
              {HOME_LETTER_MESSAGES.loadFailed}
            </p>
            <Button
              size="m"
              variant="secondary"
              disabled={letters.isFetching}
              onClick={() => void letters.refetch()}
            >
              {HOME_LETTER_MESSAGES.retry}
            </Button>
          </div>
        )
      );
    }
    if (isEmpty) {
      return (
        <p role="status" className="mt-8 text-center text-body-m text-gray-500">
          {HOME_LETTER_MESSAGES.loading}
        </p>
      );
    }
    return <NewLettersCarousel initialLetters={snapshot} />;
  };

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-linear-to-b from-sky to-white/0 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]",
        className,
      )}
      {...props}
    >
      <header className="flex h-11.5 items-center px-6.75">
        <IconButton
          label={HOME_LETTER_MESSAGES.back}
          onClick={() => router.back()}
        >
          <ChevronLeftIcon />
        </IconButton>
      </header>
      {renderBody()}
    </main>
  );
};

export default NewLettersScreen;
