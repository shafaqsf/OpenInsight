export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The app sidebar already owns "New chat" + navigation, so the chat surface
  // itself is a single full-height column — the composer centers within it.
  return <div className="h-[calc(100vh-5rem)]">{children}</div>;
}
