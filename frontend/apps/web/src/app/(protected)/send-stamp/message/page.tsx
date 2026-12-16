import MessageComposeScreen from "@/components/features/send-stamp/components/MessageComposeScreen/MessageComposeScreen";

interface SendStampMessagePageProps {
  searchParams: Promise<{ friendId?: string | string[] }>;
}

export default async function SendStampMessagePage({
  searchParams,
}: SendStampMessagePageProps) {
  const { friendId } = await searchParams;

  return (
    <MessageComposeScreen
      friendId={Array.isArray(friendId) ? friendId[0] : friendId}
    />
  );
}
