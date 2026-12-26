import Head from "next/head";
import Link from "next/link";
import { buttonPrimary, container } from "@/lib/classes";

export default function NotFound() {
  return (
    <>
      <Head>
        <title>Page not found – Pahae</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main
        className={`${container} flex min-h-screen flex-col items-start justify-center gap-6`}
      >
        <p className="font-display text-6xl font-semibold tracking-tight">
          404
        </p>
        <h1 className="font-display text-2xl font-semibold">Page not found.</h1>
        <p className="max-w-md text-muted dark:text-muted-dark">
          Return to the desktop to explore projects, education and documents.
        </p>
        <Link href="/" className={buttonPrimary}>
          Back to the desktop
        </Link>
      </main>
    </>
  );
}
