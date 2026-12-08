import { JoinTeamClient } from "@/components/JoinTeamClient";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <JoinTeamClient code={decodeURIComponent(code)} />;
}
