import { read, save } from "./session";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  House,
  UserRound,
  GraduationCap,
  CodeXml,
  Layers,
  Files,
  MessagesSquare,
  Mail,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Search,
  Download,
  MapPin,
  Globe,
  LayoutGrid,
  List,
  ArrowUpRight,
  PanelLeft,
  FolderOpen,
  FileText,
} from "lucide-react";
import {
  socialLinks,
  siteConfig,
  portfolioProjects,
  academicPath,
  skillCategories,
  testimonials,
} from "@/lib/portfolio";
const sections = {
  Me: dynamic(() => import("@/lib/aboutSection")),
  Projects: dynamic(() => import("@/lib/projectsSection")),
  Skills: dynamic(() => import("@/lib/skillsSection")),
  Achievements: dynamic(() => import("@/lib/achievementsSection")),
  Docs: dynamic(() => import("@/lib/documentsSection")),
  Feedbacks: dynamic(() => import("@/lib/feedbacksSection")),
  Contact: dynamic(() => import("@/lib/contactSection")),
};
export const routes = {
  Home: ["Home", House, "#1378d4"],
  Me: ["About me", UserRound, "#1976de", "Profile"],
  Projects: [
    "Projects",
    CodeXml,
    "#e99107",
    portfolioProjects.length + " projects",
  ],
  Skills: ["Skills", Layers, "#8652df", skillCategories.length + " categories"],
  Achievements: [
    "Education",
    GraduationCap,
    "#0aa183",
    academicPath.length + " milestones",
  ],
  Docs: ["Documents", Files, "#df4979"],
  Feedbacks: [
    "Testimonials",
    MessagesSquare,
    "#159ac5",
    testimonials.length + " reviews",
  ],
  Contact: ["Contact", Mail, "#147adb"],
};
export const folders = Object.keys(routes).slice(1, -1);
export function FolderIcon({ id }) {
  const [, Icon, color] = routes[id];
  return (
    <span className="folderArt" style={{ "--tone": color }}>
      <i />
      <b>
        <Icon size={23} strokeWidth={2.2} />
      </b>
    </span>
  );
}
export default function Explorer({ destination, documents, open }) {
  const [initial] = useState(() => read("explorer", {}));
  const [history, setHistory] = useState(initial.history || ["Home"]);
  const [position, setPosition] = useState(initial.position || 0);
  const [project, select] = useState(initial.project || null);
  const [query, search] = useState(initial.query || "");
  const [list, toggleList] = useState(initial.list || false);
  const [menu, toggle] = useState(false);
  const current = history[position];
  useEffect(() => {
    save("explorer", { history, position, project, query, list });
  }, [history, position, project, query, list]);
  const Body = sections[current];
  const field = useRef();
  function go(id, project = null) {
    select(project);
    if (id !== current) {
      setHistory([...history.slice(0, position + 1), id]);
      setPosition(position + 1);
    }
    search("");
    toggle(false);
  }
  useEffect(() => {
    if (destination) go(destination.id);
  }, [destination]);
  const q = query.trim().toLowerCase();
  const matches = [
    ...Object.entries(routes).map(([id, [label, Icon]]) => ({
      label,
      Icon,
      action: () => go(id),
    })),
    ...portfolioProjects.map((p) => ({
      label: p.title,
      Icon: FolderOpen,
      action: () => go("Projects", p.title),
    })),
    ...documents
      .filter((d) => d.available)
      .map((d) => ({ label: d.title, Icon: FileText, url: d.file })),
  ].filter((item) => item.label.toLowerCase().includes(q));
  return (
    <div
      className="explorer"
      onKeyDown={(e) => {
        if (e.key === "Escape" && (menu || query)) {
          e.stopPropagation();
          search("");
          toggle(false);
        }
      }}
    >
      <div className="tools">
        <button
          className="navToggle"
          title="Navigation"
          onClick={() => toggle(!menu)}
        >
          <PanelLeft />
        </button>
        <button
          title="Back"
          disabled={!position}
          onClick={() => {
            search("");
            select(null);
            setPosition(position - 1);
          }}
        >
          <ArrowLeft />
        </button>
        <button
          title="Forward"
          disabled={position === history.length - 1}
          onClick={() => {
            search("");
            select(null);
            setPosition(position + 1);
          }}
        >
          <ArrowRight />
        </button>
        <button
          title="Up"
          disabled={current === "Home" && !query}
          onClick={() => go("Home")}
        >
          <ArrowUp />
        </button>
        <div className="crumb">
          <button onClick={() => go("Home")}>
            <House /> <ChevronRight /> Portfolio
          </button>
          {current !== "Home" && (
            <>
              <ChevronRight />
              {routes[current][0]}
            </>
          )}
        </div>
        <label>
          <Search />
          <input
            ref={field}
            type="search"
            placeholder="Search portfolio"
            aria-label="Search portfolio"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                e.currentTarget
                  .closest(".explorer")
                  .querySelector(".results button,.results a")
                  ?.click();
            }}
          />
        </label>
      </div>
      <div className="split">
        <aside className={menu ? "visibleNav" : ""}>
          {Object.entries(routes).map(([id, [label, Icon, color]]) => (
            <button
              key={id}
              aria-current={current === id && !q ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon color={color} />
              {label}
            </button>
          ))}
          <hr />
          {socialLinks.slice(0, 2).map(({ name, url, icon: Icon }) => (
            <a key={name} href={url} target="_blank" rel="noreferrer">
              <Icon color={name === "LinkedIn" ? "#0a71b5" : undefined} />
              {name}
              <ArrowUpRight />
            </a>
          ))}
          <button className="simple" onClick={() => open("Pahae AI")}>
            <MessagesSquare />
            Ask Pahae AI
          </button>
        </aside>
        <div className="pane" key={current + !!q} onClick={() => toggle(false)}>
          {q ? (
            <div className="results">
              <h3>Search results ({matches.length})</h3>
              {matches.map(({ label, Icon, action, url }, i) =>
                url ? (
                  <a href={url} target="_blank" rel="noreferrer" key={i}>
                    <Icon />
                    {label}
                  </a>
                ) : (
                  <button key={i} onClick={action}>
                    <Icon />
                    {label}
                  </button>
                ),
              )}
              {!matches.length && (
                <p>Try a section, project or document name.</p>
              )}
            </div>
          ) : Body ? (
            <Body
              key={project}
              embedded
              clearSelected={() => select(null)}
              selectedProject={project}
              documents={documents}
            />
          ) : (
            <>
              <div className="profile">
                <img src="/avatar.webp" alt={siteConfig.name} />
                <div>
                  <h1>{siteConfig.name}</h1>
                  <p>{siteConfig.role}</p>
                  <small>
                    <MapPin /> Settat, Morocco
                  </small>
                </div>
                <a href="/docs/cv.pdf" download>
                  <Download />
                  Download CV
                </a>
              </div>
              <div className="groupHeading">
                <h2>Quick access</h2>
                <button
                  title={list ? "Grid view" : "List view"}
                  onClick={() => toggleList(!list)}
                >
                  {list ? <LayoutGrid /> : <List />}
                </button>
              </div>
              <div className={"folders " + (list ? "rows" : "")}>
                {folders.map((id) => (
                  <button key={id} onClick={() => go(id)}>
                    <FolderIcon id={id} />
                    <span>
                      {routes[id][0]}
                      <small>
                        {routes[id][3] ||
                          documents.filter((d) => d.available).length +
                            " files"}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
              <div className="groupHeading">
                <h2>Get in touch</h2>
              </div>
              <div className="connect">
                <button onClick={() => go("Contact")}>
                  <Mail color="#1475cc" />
                  Contact me
                </button>
                {socialLinks.map(({ name, url, icon: Icon }, i) => (
                  <a key={name} href={url} target="_blank" rel="noreferrer">
                    <Icon color={["#24292f", "#0877be", "#059956"][i]} />
                    {name}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <footer>
        <span>
          {q
            ? matches.length + " results"
            : current === "Home"
              ? "6 folders"
              : routes[current][0]}
        </span>
        <a href="/portfolio">
          <Globe /> Open simple portfolio <ArrowUpRight />
        </a>
      </footer>
    </div>
  );
}
