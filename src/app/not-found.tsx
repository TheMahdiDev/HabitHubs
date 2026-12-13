import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
        <SearchX className="size-7" />
      </span>
      <h1 className="text-2xl font-extrabold">این صفحه پیدا نشد</h1>
      <p className="text-sm leading-7 text-muted-foreground">
        شاید لینک عادت اشتباه است؛ از میان یک میلیون عادت، یکی دیگر را امتحان کن.
      </p>
      <Link
        href="/"
        className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
      >
        بازگشت به خانه
      </Link>
    </div>
  );
}
