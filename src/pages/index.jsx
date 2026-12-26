import Wallpaper from "@/windows/Wallpaper";
import { read, save, useStored } from "@/windows/session";
import { useState, useRef, useEffect, memo } from "react";
import { existsSync } from "fs";
import path from "path";
import dynamic from "next/dynamic";
import {
  Search,
  Minus,
  Square,
  Copy,
  X,
  Power,
  Wifi,
  WifiOff,
  Globe,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Mic,
  Check,
  Settings,
  Sun,
  ArrowUpRight,
} from "lucide-react";
import Desktop from "@/windows/Desktop";
import Explorer, { routes } from "@/windows/Explorer";
import { apps, games } from "@/utils/apps";
import { voiceCommands } from "@/utils/constants";
import { normalizeDocuments } from "@/lib/portfolio";
export function getStaticProps() {
  return {
    props: {
      documents: normalizeDocuments((file) =>
        existsSync(path.join(process.cwd(), "public", file)),
      ),
    },
  };
}
const programs = {
  Home: Explorer,
  "VS Code": dynamic(() => import("@/apps/Code")),
  PFE: dynamic(() => import("@/components/PFE")),
  "Pahae AI": dynamic(() => import("@/lib/aiAssistant")),
  Terminal: dynamic(() => import("@/windows/Terminal")),
  "Audio Player": dynamic(() => import("@/apps/AudioPlayer")),
  Bin: dynamic(() => import("@/apps/Bin")),
  Chrome: dynamic(() => import("@/apps/Chrome")),
  File: dynamic(() => import("@/apps/File")),
  Folder: dynamic(() => import("@/apps/Folder")),
  "Image Viewer": dynamic(() => import("@/apps/ImageViewer")),
  "My Audios": dynamic(() => import("@/apps/MesAudios")),
  "My Images": dynamic(() => import("@/apps/MesImages")),
  "My Videos": dynamic(() => import("@/apps/MesVideos")),
  "PDF Reader": dynamic(() => import("@/apps/PDFReader")),
  Paint: dynamic(() => import("@/apps/Paint")),
  "This PC": dynamic(() => import("@/apps/ThisPC")),
  "Video Player": dynamic(() => import("@/apps/VideoPlayer")),
  "Infinite Zoom": dynamic(() => import("@/games/InfiniteZoom")),
  "Little Alchemy": dynamic(() => import("@/games/LittleAlchemy")),
  Pointer: dynamic(() => import("@/games/Pointer")),
  Universe: dynamic(() => import("@/games/Universe")),
};
const titles = {
  Home: "Portfolio",
  CV: "CV.pdf",
  Bin: "Recycle Bin",
  Folder: "Files",
};
const pictures = Object.fromEntries(
  [...apps, ...games].map((a) => [a.id, a.icon]),
);
function Icon({ id }) {
  if (routes[id] && id !== "Home") {
    const [, Glyph, color] = routes[id];
    return <Glyph color={color} />;
  }
  return (
    <img
      alt=""
      draggable="false"
      src={
        pictures[id] ||
        "/app_icons/" +
          ({
            Home: "files.png",
            CV: "pdf.svg",
            "My Videos": "video.png",
            "My Audios": "audio.png",
            "My Images": "folder.png",
            "PDF Reader": "pdf.svg",
          }[id] || "file.png")
      }
    />
  );
}
const shortcuts = ["Home", "Chrome", "Terminal", "Pahae AI", "Paint"];
const launcher = [
  "Home",
  "Projects",
  "Skills",
  "Docs",
  "CV",
  "Contact",
  "Me",
  "Achievements",
  "Feedbacks",
  ...apps.map((a) => a.id),
  "My Videos",
  "My Images",
  "My Audios",
  "PFE",
  ...games.map((a) => a.id),
];
function Frame({
  id,
  active,
  hidden,
  focus,
  close,
  minimize,
  open,
  documents,
  destination,
  source,
  offset,
}) {
  const [mode, setMode] = useStored("mode." + id, "");
  const [geometry] = useState(() => read("bounds." + id, {}));
  useEffect(() => {
    const el = ref.current;
    function remember() {
      if (innerWidth <= 760 || el.hidden || mode) return;
      const { left, top, width, height } = el.style;
      save("bounds." + id, { left, top, width, height });
    }
    const observer = new ResizeObserver(remember);
    observer.observe(el);
    window.addEventListener("pagehide", remember);
    window.addEventListener("pointerup", remember);
    return () => {
      observer.disconnect();
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("pointerup", remember);
    };
  }, [id, mode]);
  const ref = useRef();
  const App = programs[id];
  const drag = useRef();
  function resize() {
    const el = ref.current;
    if (!el || el.hidden || mode || innerWidth <= 760) return;
    const box = el.getBoundingClientRect();
    el.style.left =
      Math.max(0, Math.min(innerWidth - box.width, box.left)) + "px";
    el.style.top =
      Math.max(0, Math.min(innerHeight - 54 - box.height, box.top)) + "px";
  }
  useEffect(() => {
    if (!hidden && ref.current.style.left) resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [mode, hidden]);
  function start(e) {
    if (e.button || e.target.closest("button") || mode || innerWidth <= 760)
      return;
    const box = ref.current.getBoundingClientRect();
    drag.current = [e.clientX - box.x, e.clientY - box.y];
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag.current) return;
    const el = ref.current;
    el.style.left =
      Math.max(
        0,
        Math.min(innerWidth - el.offsetWidth, e.clientX - drag.current[0]),
      ) + "px";
    el.style.top =
      Math.max(
        0,
        Math.min(
          innerHeight - 54 - el.offsetHeight,
          e.clientY - drag.current[1],
        ),
      ) + "px";
  }
  function end(e) {
    if (!drag.current) return;
    drag.current = null;
    if (e.clientY < 6) setMode("full");
    else if (e.clientX < 7) setMode("left");
    else if (e.clientX > innerWidth - 7) setMode("right");
  }
  const maximize = () => setMode(mode ? "" : "full");
  return (
    <section
      className={"frame " + mode + (active ? " focused" : "")}
      hidden={hidden}
      aria-label={titles[id] || id}
      ref={ref}
      style={{ ...geometry, "--offset": offset + "px" }}
      onPointerDownCapture={focus}
      onFocusCapture={focus}
    >
      <header
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => (drag.current = null)}
        onDoubleClick={(e) => {
          if (!e.target.closest("button")) maximize();
        }}
      >
        <div>
          <Icon id={id} />
          {titles[id] || id}
        </div>
        <button title="Minimize" onClick={minimize}>
          <Minus />
        </button>
        <button title={mode ? "Restore" : "Maximize"} onClick={maximize}>
          {mode ? <Copy /> : <Square />}
        </button>
        <button title="Close" onClick={close}>
          <X />
        </button>
      </header>
      <div className="content" data-program={id}>
        {id === "CV" ? (
          <>
            <div className="p-2 text-center text-blue-700">
              <a href="/docs/cv.pdf" target="_blank" rel="noreferrer">
                Open CV in a new tab ↗
              </a>
            </div>
            <iframe
              src="/docs/cv.pdf"
              title="Curriculum Vitae"
              className="w-full h-[calc(100%-40px)]"
            />
          </>
        ) : (
          <App
            embedded
            active={active}
            page={id}
            source={source}
            setPage={(item) => (item ? open(item) : close())}
            open={open}
            documents={documents}
            destination={destination}
          />
        )}
      </div>
    </section>
  );
}
function Clock({ toggle }) {
  const [now, set] = useState(null);
  useEffect(() => {
    let t;
    function tick() {
      set(new Date());
      t = setTimeout(t, 60020 - (Date.now() % 60000));
    }
    tick();
    return () => clearTimeout(t);
  }, []);
  return (
    <button className="clock" title="Calendar" onClick={toggle}>
      {now?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      <br />
      {now?.toLocaleDateString("en-GB")}
    </button>
  );
}
function Calendar() {
  const now = new Date();
  const [delta, set] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + delta, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return (
    <div className="calendar">
      <div>
        <button onClick={() => set(delta - 1)} title="Previous month">
          <ChevronLeft />
        </button>
        <button onClick={() => set(0)} title="Today">
          {first.toLocaleDateString("en", { month: "long", year: "numeric" })}
        </button>
        <button onClick={() => set(delta + 1)} title="Next month">
          <ChevronRight />
        </button>
      </div>
      <section>
        {"MTWTFSS".split("").map((l, i) => (
          <b key={i}>{l}</b>
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            style={{
              gridColumn: i ? undefined : ((first.getDay() + 6) % 7) + 1,
            }}
            className={!delta && now.getDate() === i + 1 ? "today" : ""}
          >
            {i + 1}
          </span>
        ))}
      </section>
    </div>
  );
}
function Start({ open }) {
  const [q, search] = useState("");
  const results = launcher.filter((id) =>
    (id + " " + (titles[id] || routes[id]?.[0] || ""))
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  function voice() {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new Recognition();
    r.lang = "en-US";
    r.onresult = (e) => {
      const value = e.results[0][0].transcript.toLowerCase();
      const command = voiceCommands.find(
        (c) => c.page && c.words.some((w) => value.split(" ").includes(w)),
      );
      if (command) open(command.page);
      else search(value);
    };
    r.onerror = () => search("");
    r.start();
  }
  return (
    <>
      <label>
        <Search />
        <input
          type="search"
          autoFocus
          placeholder="Find apps and folders"
          value={q}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) open(results[0]);
          }}
        />
        {(window.SpeechRecognition || window.webkitSpeechRecognition) && (
          <button title="Voice search" onClick={voice}>
            <Mic />
          </button>
        )}
      </label>
      <h3>{q ? "Search results" : "All apps"}</h3>
      <div className="apps">
        {results.map((id) => (
          <button key={id} onClick={() => open(id)}>
            <Icon id={id} />
            {titles[id] || routes[id]?.[0] || id}
          </button>
        ))}
        {!results.length && <span>No results</span>}
      </div>
      <footer>
        <button onClick={() => open("Me")}>
          <img src="/avatar.webp" alt="" />
          Bahaa-eddine Lamrissi
        </button>
        <a href="/____Shutdown" title="Power">
          <Power />
        </a>
      </footer>
    </>
  );
}
const Surface = memo(Desktop);
export default function Home({ documents }) {
  const [windows, set] = useState([]);
  const [ready, mark] = useState(false);
  const [leaving, leave] = useState(false);

  useEffect(() => {
    const stored = read("windows", []);
    if (Array.isArray(stored))
      set(
        stored.filter(
          (w) => w && (Object.hasOwn(programs, w.id) || w.id === "CV"),
        ),
      );
    mark(true);
  }, []);
  useEffect(() => {
    if (ready)
      save(
        "windows",
        windows.map(({ destination, ...rest }) => rest),
      );
  }, [windows, ready]);
  const [panel, show] = useState("");
  const [plain, light] = useState(false);
  const [online, network] = useState(true);
  const [night, darken] = useState(false);
  useEffect(() => {
    if (panel === "start") {
      leave(true);
      return;
    }
    if (panel || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      leave(false);
      return;
    }
    const timer = setTimeout(() => leave(false), 175);
    return () => clearTimeout(timer);
  }, [panel]);
  const active = windows.filter((w) => !w.hidden).at(-1)?.id;
  function toggle(p) {
    show((v) => (v === p ? "" : p));
  }
  function open(target, task = false, fileId) {
    show("");
    if (!target) return;
    const id = routes[target] ? "Home" : target;
    if (!programs[id] && id !== "CV") return;
    if (id === "Folder" && !localStorage.getItem("currentFolder"))
      localStorage.setItem("currentFolder", "C:/Users/pahae/desktop");
    const src = localStorage.getItem(
      id === "Folder" ? "currentFolder" : "currentFile",
    );
    set((prev) => {
      const w = prev.find((a) => a.id === id) || {
        id,
        offset: (prev.length % 4) * 14,
      };
      const next = { ...w, hidden: false };
      if (id === "VS Code" && fileId) next.destination = { fileId };
      if (id === "Home" && !task) next.destination = { id: target };
      if (
        !task &&
        [
          "Folder",
          "File",
          "Image Viewer",
          "PDF Reader",
          "Video Player",
          "Audio Player",
        ].includes(id)
      )
        next.source = src;
      return [...prev.filter((a) => a.id !== id), next];
    });
  }
  const hide = (id) =>
    set((prev) => prev.map((w) => (w.id === id ? { ...w, hidden: true } : w)));
  function close(id) {
    save("mode." + id, undefined);
    save("bounds." + id, undefined);
    if (id === "Home")
      for (const k of ["explorer", "projectsFilter", "docsType", "docsQuery"])
        save(k, undefined);
    if (id === "Terminal") sessionStorage.removeItem("pahae.term");
    if (id === "Pahae AI") sessionStorage.removeItem("pahae.chat");
    if (id === "Folder") save("folderNav", undefined);
    set((prev) => prev.filter((w) => w.id !== id));
  }
  function desktop() {
    show("");
    set((prev) =>
      prev.map((w) => ({
        ...w,
        hidden: active ? true : (w.wasHidden ?? false),
        wasHidden: active ? w.hidden : undefined,
      })),
    );
  }
  useEffect(() => {
    const sync = () => network(navigator.onLine);
    sync();
    light(
      (localStorage.getItem("plain") === null
        ? navigator.deviceMemory <= 2 ||
          navigator.hardwareConcurrency <= 2 ||
          !!navigator.connection?.saveData
        : localStorage.getItem("plain") === "true") ||
        location.search.includes("safe"),
    );
    darken(localStorage.getItem("night") === "true");
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    function key(e) {
      if (e.defaultPrevented || e.isComposing) return;
      if (!panel && active === "VS Code" && e.target.closest(".codeApp"))
        return;
      const typing = e.target.closest("textarea,input,[contenteditable=true]");
      if (e.key === "Escape") {
        if (panel) show("");
        else if (document.querySelector(".desktopMenu"))
          window.dispatchEvent(new Event("click"));
        else if (active) close(active);
        return;
      }
      if (panel && e.key !== "k") return;
      if (
        !typing &&
        active &&
        (["Backspace", "BrowserBack", "BrowserForward"].includes(e.key) ||
          (e.altKey && ["ArrowLeft", "ArrowRight"].includes(e.key)))
      ) {
        const forward = e.key === "ArrowRight" || e.key === "BrowserForward";
        const nav = document.querySelector(
          '.focused [title="' + (forward ? "Forward" : "Back") + '"]',
        );
        e.preventDefault();
        if (nav && !nav.disabled) nav.click();
        else if (!forward && active !== "Home") close(active);
        return;
      }
      if (!typing && e.altKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        desktop();
      }
      if (!typing && e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        open("Home");
      }
      if (e.ctrlKey && e.key === "f" && active === "Home" && !panel) {
        e.preventDefault();
        document.querySelector(".tools input")?.focus();
      }

      if (e.ctrlKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle("start");
      }
      if (e.altKey && e.key.toLowerCase() === "m" && active) {
        e.preventDefault();
        hide(active);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, panel]);
  const pinned = [...new Set([...shortcuts, ...windows.map((w) => w.id)])];
  return (
    <main
      className={"os " + (plain ? "plain " : "") + (night ? "night dark" : "")}
      onPointerDown={(e) => {
        if (!e.target.closest(".panelOS,.bar")) show("");
      }}
    >
      <Wallpaper plain={plain} />
      <Surface page={active} setPage={open} />
      {windows.map((w) => (
        <Frame
          key={w.id + (w.source || "")}
          {...w}
          documents={documents}
          active={active === w.id}
          focus={() => {
            if (active !== w.id) open(w.id, true);
          }}
          close={() => close(w.id)}
          minimize={() => hide(w.id)}
          open={open}
        />
      ))}
      {(panel || leaving) && (
        <section
          inert={leaving && !panel}
          className={"panelOS " + (panel || "start closing")}
        >
          {panel === "start" || !panel ? (
            <Start open={open} />
          ) : panel === "date" ? (
            <Calendar />
          ) : (
            <>
              <h3>Quick settings</h3>
              <button
                onClick={() => {
                  darken(!night);
                  localStorage.setItem("night", !night);
                }}
              >
                <Sun />
                Dark mode{night && <Check />}
              </button>
              <button
                onClick={() => {
                  light(!plain);
                  localStorage.setItem("plain", !plain);
                }}
              >
                <Monitor />
                Lightweight mode{plain && <Check />}
              </button>
              <div>
                {online ? <Wifi /> : <WifiOff />}
                {online ? "Connected" : "Offline"}
              </div>
              <a href="/portfolio">
                <Globe />
                Simple portfolio
                <ArrowUpRight />
              </a>
            </>
          )}
        </section>
      )}
      <nav className="bar">
        <a href="/portfolio" title="Simple portfolio">
          <Globe />
          Simple portfolio
        </a>
        <div className="dock">
          <button
            title="Start"
            onClick={() => toggle("start")}
            aria-expanded={panel === "start"}
          >
            <span className="winLogo" />
          </button>
          <button
            className="find"
            title="Search (Ctrl + K)"
            onClick={() => toggle("start")}
          >
            <Search />
            <span>Search</span>
          </button>
          {pinned.map((id) => (
            <button
              key={id}
              title={titles[id] || id}
              className={
                (windows.some((w) => w.id === id) ? "running " : "") +
                (active === id ? "selected" : "")
              }
              onClick={() => {
                show("");
                active === id ? hide(id) : open(id, true);
              }}
            >
              <Icon id={id} />
            </button>
          ))}
        </div>
        <div className="tray">
          <button title="Quick settings" onClick={() => toggle("settings")}>
            {online ? <Wifi /> : <WifiOff />}
            <Settings />
          </button>
          <Clock toggle={() => toggle("date")} />
          <button className="peek" title="Show desktop" onClick={desktop} />
        </div>
      </nav>
    </main>
  );
}
