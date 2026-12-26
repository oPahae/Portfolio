import "@/styles/code.css";
import { useEffect } from "react";
import "@/styles/globals.css";
import "@/styles/desktop.css";
import Head from "next/head";
import { siteConfig } from "@/lib/portfolio";
export default function App({ Component, pageProps }) {
  useEffect(() => {
    let timer, original;
    const messages = [
      "Come back soon!",
      "Your desktop is waiting",
      "See you soon · PahaeOS",
    ];
    function blur() {
      if (timer) return;
      original = document.title;
      let i = 0;
      function change() {
        document.title = messages[i++ % messages.length];
      }
      change();
      timer = window.setInterval(change, 1300);
    }
    function focus() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        document.title = original;
      }
    }
    function visibility() {
      if (document.hidden) blur();
      else focus();
    }
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      focus();
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [Component]);
  return (
    <>
      <Head>
        <title>{siteConfig.title}</title>
        <meta name="description" content={siteConfig.description} />
        <meta name="author" content={siteConfig.name} />
        <link rel="icon" href="/logo.png" />
        <meta property="og:image" content={siteConfig.domain + "/me.png"} />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
