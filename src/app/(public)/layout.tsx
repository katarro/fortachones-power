import { ThemeToggle } from "@/shared/ui/ThemeToggle";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-4">
        <div className="stencil-tape h-3 border-[3px] border-border" aria-hidden />
        <p className="font-display text-4xl uppercase">Fortachones Power</p>
        <ThemeToggle className="self-start" />
      </header>
      {children}
    </main>
  );
}
