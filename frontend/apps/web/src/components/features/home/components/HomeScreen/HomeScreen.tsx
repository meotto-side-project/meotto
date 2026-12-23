"use client";

import { useRouter } from "next/navigation";

import Button from "@/components/ui/Button/Button";

import { HOME_MESSAGES } from "../../constants/messages";
import { HOME_ROUTES } from "../../constants/routes";
import { useHomeStatusQuery } from "../../queries/useHomeStatusQuery";
import EmptyTomatoBox from "../EmptyTomatoBox/EmptyTomatoBox";
import HomeShell from "../HomeShell/HomeShell";
import NewLetterEnvelope from "../NewLetterEnvelope/NewLetterEnvelope";
import TomatoBox from "../TomatoBox/TomatoBox";

interface HomeScreenProps {
  onAddClick: () => void;
}

const HomeScreen = ({ onAddClick }: HomeScreenProps) => {
  const router = useRouter();
  const home = useHomeStatusQuery();

  const renderContent = () => {
    if (home.isPending) {
      return (
        <p
          role="status"
          className="mt-10 text-center text-body-m text-gray-500"
        >
          {HOME_MESSAGES.loading}
        </p>
      );
    }

    if (home.isError) {
      return (
        <div className="mt-10 flex flex-col items-center gap-4">
          <p role="alert" className="text-body-m text-gray-500">
            {HOME_MESSAGES.loadFailed}
          </p>
          <Button
            size="m"
            variant="secondary"
            disabled={home.isFetching}
            onClick={() => void home.refetch()}
          >
            {HOME_MESSAGES.retry}
          </Button>
        </div>
      );
    }

    const { newLetterCount, month, stampCount, shelves } = home.data;

    if (newLetterCount > 0) {
      return (
        <NewLetterEnvelope
          newLetterCount={newLetterCount}
          onOpen={() => router.push(HOME_ROUTES.newLetters)}
        />
      );
    }

    if (stampCount > 0) {
      return (
        <TomatoBox month={month} stampCount={stampCount} shelves={shelves} />
      );
    }

    return <EmptyTomatoBox month={month} />;
  };

  const hasNewLetter = home.isSuccess && home.data.newLetterCount > 0;

  return (
    <HomeShell
      tone={hasNewLetter ? "sky" : "default"}
      onTabSelect={(tab) => {
        if (tab === "my") router.push(HOME_ROUTES.myBoard);
        if (tab === "friend") router.push(HOME_ROUTES.friends);
      }}
      onAddClick={onAddClick}
    >
      {renderContent()}
    </HomeShell>
  );
};

export default HomeScreen;
