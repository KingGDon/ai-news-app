import { Show, UserButton } from "@clerk/nextjs";
import { AuthModal } from "./auth-modal";

export default function Home() {
  return (
    <>
      <Show when="signed-out">
        <AuthModal />
      </Show>
      <Show when="signed-in">
        <header className="flex items-center justify-between border-b px-6 py-3">
          <span className="font-semibold">AI 뉴스 수집기</span>
          <UserButton />
        </header>
        <main className="flex-1 p-6">{/* TODO: 뉴스 카드 목록 */}</main>
      </Show>
    </>
  );
}
