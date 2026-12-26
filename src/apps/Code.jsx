import { useState, useEffect, useRef } from "react";
import {
  Files,
  Search,
  Play,
  Save,
  FilePlus2,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  X,
  Download,
  Upload,
  Folder,
  FileCode2,
  Settings,
  PanelLeft,
  RefreshCw,
  Command,
  WrapText,
  Check,
} from "lucide-react";
import {
  files,
  write,
  root,
  newEntry,
  monaco,
  language,
  pathOf,
} from "@/code/workspace";
import { read, save } from "@/windows/session";
import Preview from "@/code/Preview";
const example =
  'const developer = "Bahaa-eddine";\n\nfunction welcome(name) {\n    return "Welcome to " + name + "’s portfolio!";\n}\n\nconsole.log(welcome(developer));\n';
function badge(name) {
  const ext = name.split(".").pop().toLowerCase();
  const spec = {
    js: ["JS", "#ecd452"],
    ts: ["TS", "#55aafa"],
    html: ["<>", "#ff9067"],
    css: ["#", "#66c5ff"],
    json: ["{}", "#e7c866"],
    py: ["Py", "#82c5fb"],
    java: ["J", "#e88456"],
    md: ["M", "#68a5fb"],
  }[ext];
  return spec ? <b style={{ color: spec[1] }}>{spec[0]}</b> : <FileCode2 />;
}
const draft = (id) => "pahae.code.draft." + id;
export default function Code({ destination, active }) {
  const [initial] = useState(() => read("code.workspace", {}));
  const [entries, setEntries] = useState([]);
  const [tabs, setTabs] = useState(initial.tabs || []);
  const [current, choose] = useState(initial.current);
  const [side, sidebar] = useState(() => (innerWidth < 650 ? "" : "Explorer"));
  useEffect(() => {
    const narrow = matchMedia("(max-width: 620px)");
    function adapt() {
      if (narrow.matches) sidebar("");
    }
    narrow.addEventListener("change", adapt);
    return () => narrow.removeEventListener("change", adapt);
  }, []);
  const [folder, selectFolder] = useState(root);
  const [expanded, expand] = useState(initial.expanded || []);
  const [ready, start] = useState(false);
  const [api, loaded] = useState(null);
  const [message, notice] = useState("Loading editor…");
  const [cursor, position] = useState({ lineNumber: 1, column: 1 });
  const [dialog, prompt] = useState("");
  const [query, search] = useState("");
  const [job, run] = useState(null);
  const [wrap, toggleWrap] = useState(!!initial.wrap);
  const [dirty, mark] = useState({});
  const host = useRef(),
    editor = useRef(),
    models = useRef(new Map()),
    views = useRef(new Map()),
    upload = useRef(),
    action = useRef();
  const file = entries.find((f) => f.id === current);
  const textFiles = entries.filter((f) => f.type === "file");
  const lang = file ? language(file.name) : "";
  const model = (id) => models.current.get(id);
  function text(f) {
    return (
      model(f.id)?.getValue() ??
      sessionStorage.getItem(draft(f.id)) ??
      f.content ??
      ""
    );
  }
  async function refresh() {
    try {
      setEntries(await files());
    } catch (e) {
      notice(e.message);
    }
  }
  function open(f) {
    if (!f) return;
    setTabs((old) => (old.includes(f.id) ? old : [...old, f.id]));
    choose(f.id);
    selectFolder(f.path);
    if (f.path !== root) expand((old) => Array.from(new Set([...old, f.path])));
    if (
      innerWidth < 650 ||
      host.current?.closest(".codeApp")?.clientWidth < 620
    )
      sidebar("");
    prompt("");
  }
  useEffect(() => {
    let stopped = false;
    files()
      .then((list) => {
        if (stopped) return;
        setEntries(list);
        const ids = tabs.filter((id) => list.some((f) => f.id === id));
        setTabs(ids);
        choose(ids.includes(current) ? current : ids.at(-1));
        start(true);
      })
      .catch(() => notice("Local file storage is unavailable."));
    monaco()
      .then((m) => {
        if (stopped) return;
        editor.current = m.editor.create(host.current, {
          model: null,
          theme: "vs-dark",
          automaticLayout: true,
          fontSize: 14,
          fontFamily: 'Consolas, "Liberation Mono", monospace',
          lineHeight: 22,
          minimap: { enabled: false },
          occurrencesHighlight: "off",
          scrollBeyondLastLine: false,
          wordWrap: wrap ? "on" : "off",
          padding: { top: 10 },
          fontLigatures: true,
          bracketPairColorization: { enabled: true },
          smoothScrolling: false,
          tabSize: 2,
          accessibilitySupport: "auto",
          fixedOverflowWidgets: false,
        });
        editor.current.onDidChangeCursorPosition((e) => position(e.position));
        editor.current.onDidChangeModelContent(() => action.current.changed());
        loaded(m);
        notice("");
      })
      .catch(() => notice("Editor unavailable. Reload to retry."));
    window.addEventListener("desktop-files", refresh);
    return () => {
      stopped = true;
      window.removeEventListener("desktop-files", refresh);
      editor.current?.dispose();
      editor.current = null;
      models.current.forEach((m) => m.dispose());
      models.current.clear();
    };
  }, []);
  useEffect(() => {
    if (ready) save("code.workspace", { tabs, current, expanded, wrap });
  }, [ready, tabs, current, expanded, wrap]);
  useEffect(() => {
    if (ready && destination?.fileId)
      open(entries.find((f) => f.id === destination.fileId));
  }, [ready, destination]);
  useEffect(() => {
    if (!api || !ready) return;
    if (!file) {
      editor.current.setModel(null);
      return;
    }
    let m = model(current);
    if (!m) {
      m = api.editor.createModel(
        text(file),
        lang,
        api.Uri.file("/desktop/" + pathOf(file)),
      );
      models.current.set(current, m);
      if (m.getValue() !== file.content)
        mark((old) => ({ ...old, [current]: true }));
    }
    editor.current.setModel(m);
    if (views.current.has(current))
      editor.current.restoreViewState(views.current.get(current));
    if (active) editor.current.focus();
    return () => {
      if (editor.current?.getModel())
        views.current.set(current, editor.current.saveViewState());
    };
  }, [api, ready, current, file?.name]);
  useEffect(() => {
    editor.current?.updateOptions({ wordWrap: wrap ? "on" : "off" });
  }, [wrap]);
  function changed() {
    if (!file || !model(current)) return;
    const value = model(current).getValue();
    const unsaved = value !== file.content;
    mark((old) =>
      old[current] === unsaved ? old : { ...old, [current]: unsaved },
    );
    try {
      if (unsaved) sessionStorage.setItem(draft(current), value);
      else sessionStorage.removeItem(draft(current));
    } catch {
      notice("Draft storage full. Save or download this file.");
    }
  }
  function close(id) {
    if (
      (dirty[id] || sessionStorage.getItem(draft(id)) !== null) &&
      !confirm("Discard the unsaved changes in this tab?")
    )
      return;
    sessionStorage.removeItem(draft(id));
    const remaining = tabs.filter((i) => i !== id);
    setTabs(remaining);
    if (current === id) choose(remaining.at(-1));
    model(id)?.dispose();
    models.current.delete(id);
    views.current.delete(id);
    mark((old) => ({ ...old, [id]: false }));
  }
  async function commit() {
    if (!file || !model(current)) return;
    const content = text(file);
    try {
      await write({ ...file, content }, false, file.content);
      if (model(current)?.getValue() === content) {
        sessionStorage.removeItem(draft(current));
        mark((old) => ({ ...old, [current]: false }));
      }
      notice("Saved " + file.name);
    } catch (e) {
      notice(e.message);
    }
  }
  function ask(kind) {
    search("");
    prompt(kind);
  }
  async function create(name, isFolder = false, content = "") {
    name = name.trim();
    if (!name || /[\\/:*?"<>|]/.test(name) || /^\.+$/.test(name)) {
      notice("Enter a valid file or folder name.");
      return;
    }
    try {
      const entry = newEntry(name, folder, isFolder, content);
      await write(entry, true);
      await refresh();
      if (isFolder) {
        expand((old) => [...old, entry.path]);
        selectFolder(entry.path);
        prompt("");
      } else open(entry);
      notice("Created " + name);
    } catch (e) {
      notice(e.message);
    }
  }
  async function sample() {
    let name = "hello.js",
      i = 1;
    while (entries.some((f) => f.path === folder && f.name === name))
      name = "hello-" + i++ + ".js";
    await create(name, false, example);
  }
  function download() {
    if (!file) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text(file)], { type: "text/plain" }),
    );
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function execute() {
    if (!file) return;
    const js = lang === "javascript";
    const html =
      lang === "html"
        ? file
        : lang === "css"
          ? textFiles.find(
              (f) => f.path === file.path && f.name === "index.html",
            )
          : null;
    if (!html && !js) {
      notice(
        "Run JavaScript or HTML. Other languages support editing and export.",
      );
      return;
    }
    const assets = Object.fromEntries(
      textFiles
        .filter((f) => f.path === file.path)
        .map((f) => [f.name, text(f)]),
    );
    const entry = html || file;
    run({ id: Date.now(), js, name: entry.name, code: text(entry), assets });
    notice("");
  }
  function toggleSide(title) {
    sidebar(side === title ? "" : title);
    search("");
  }
  const commands = [
    ["New File", () => ask("New File"), "Ctrl+N"],
    ["New Folder", () => ask("New Folder")],
    ["Go to File", () => ask("Open File"), "Ctrl+P"],
    ["Save", commit, "Ctrl+S"],
    ["Run / Preview", execute, "F5"],
    ["Find", () => editor.current?.getAction("actions.find")?.run(), "Ctrl+F"],
    [
      "Replace",
      () =>
        editor.current
          ?.getAction("editor.action.startFindReplaceAction")
          ?.run(),
      "Ctrl+H",
    ],
    [
      "Format Document",
      () => editor.current?.getAction("editor.action.formatDocument")?.run(),
      "Shift+Alt+F",
    ],
    ["Toggle Word Wrap", () => toggleWrap(!wrap), "Alt+Z"],
    ["Download File", download],
    ["Import File", () => upload.current.click()],
    [
      "Editor Commands",
      () =>
        editor.current?.trigger("keyboard", "editor.action.quickCommand", null),
      "F1",
    ],
  ];
  function keyboard(e) {
    if (!active || document.querySelector(".panelOS:not(.closing)")) return;
    if (e.key === "Escape" && dialog) {
      e.preventDefault();
      e.stopPropagation();
      prompt("");
      editor.current?.focus();
      return;
    }
    const control = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    const fn = control
      ? {
          s: commit,
          n: () => ask("New File"),
          p: () => ask(e.shiftKey ? "Commands" : "Open File"),
          b: () => toggleSide("Explorer"),
        }[k]
      : k === "f5"
        ? execute
        : e.altKey && k === "z"
          ? () => toggleWrap(!wrap)
          : null;
    if (fn) {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  }
  action.current = { keyboard, changed };
  useEffect(() => {
    const handler = (e) => action.current.keyboard(e);
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, []);
  function tree(path, depth = 0) {
    return entries
      .filter((f) => (f.type === "folder" ? f.ppath === path : f.path === path))
      .map((f) => {
        const dir = f.type === "folder",
          shown = expanded.includes(f.path);
        return (
          <div key={f.id}>
            <button
              className={
                (dir ? folder === f.path : current === f.id) ? "highlight" : ""
              }
              style={{ paddingLeft: 12 + depth * 14 }}
              title={pathOf(f)}
              onClick={() => {
                if (!dir) return open(f);
                selectFolder(shown ? path : f.path);
                expand((old) =>
                  shown ? old.filter((p) => p !== f.path) : [...old, f.path],
                );
              }}
            >
              {dir ? (
                <>
                  {shown ? <ChevronDown /> : <ChevronRight />}
                  <Folder color="#d6ad64" />
                </>
              ) : (
                badge(f.name)
              )}
              <span>{f.name}</span>
            </button>
            {dir && shown && tree(f.path, depth + 1)}
          </div>
        );
      });
  }
  const options = (
    dialog === "Commands"
      ? commands
      : textFiles.map((f) => [pathOf(f), () => open(f)])
  ).filter(([name]) => name.toLowerCase().includes(query.toLowerCase()));
  function option(fn) {
    prompt("");
    fn();
  }
  const creating = dialog.startsWith("New");
  return (
    <div className="codeApp">
      <div className="codeBar">
        <button title="Explorer" onClick={() => toggleSide("Explorer")}>
          <PanelLeft />
        </button>
        <button
          onClick={() => ask("Commands")}
          title="Command Palette (Ctrl+Shift+P)"
        >
          <Command />
          Commands
        </button>
        <button className="codeSearch" onClick={() => ask("Open File")}>
          <Search /> {file?.name || "Go to File"}
        </button>
        <button title="Save (Ctrl+S)" disabled={!file} onClick={commit}>
          <Save />
        </button>
        <button title="Download file" disabled={!file} onClick={download}>
          <Download />
        </button>
        <button title="Run / Preview (F5)" disabled={!file} onClick={execute}>
          <Play color="#82d398" />
          Run
        </button>
      </div>
      <div className="codeBody">
        <div className="activity">
          {[
            ["Explorer", Files],
            ["Search", Search],
          ].map(([name, Icon]) => (
            <button
              key={name}
              title={name}
              aria-pressed={side === name}
              onClick={() => toggleSide(name)}
            >
              <Icon />
            </button>
          ))}
          <button title="Run / Preview" onClick={execute}>
            <Play />
          </button>
          <button
            title="Word wrap"
            aria-pressed={wrap}
            onClick={() => toggleWrap(!wrap)}
          >
            <WrapText />
          </button>
          <button title="Commands" onClick={() => ask("Commands")}>
            <Settings />
          </button>
        </div>
        {side && (
          <div className="codeSide">
            <div>
              {side.toUpperCase()}
              <button title="Refresh files" onClick={refresh}>
                <RefreshCw />
              </button>
            </div>
            {side === "Explorer" ? (
              <>
                <div className="codeDir">
                  <button
                    onClick={() => selectFolder(root)}
                    title="Desktop root"
                  >
                    DESKTOP
                  </button>
                  <button title="New File" onClick={() => ask("New File")}>
                    <FilePlus2 />
                  </button>
                  <button title="New Folder" onClick={() => ask("New Folder")}>
                    <FolderPlus />
                  </button>
                  <button
                    title="Import file"
                    onClick={() => upload.current.click()}
                  >
                    <Upload />
                  </button>
                </div>
                <section>
                  {tree(root)}
                  {!entries.length && (
                    <p>Create a file or import one from your device.</p>
                  )}
                </section>
              </>
            ) : (
              <>
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Search files"
                />
                <section>
                  {query &&
                    textFiles
                      .filter((f) =>
                        (pathOf(f) + " " + text(f))
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                      )
                      .map((f) => (
                        <button key={f.id} onClick={() => open(f)}>
                          {badge(f.name)}
                          <span>{pathOf(f)}</span>
                        </button>
                      ))}
                </section>
              </>
            )}
          </div>
        )}
        <div className="workbench">
          <div className="editGroup">
            <div className="codeTabs">
              {tabs.map((id) => {
                const f = textFiles.find((e) => e.id === id);
                return (
                  f && (
                    <div key={id} className={id === current ? "activeTab" : ""}>
                      <button onClick={() => open(f)} title={pathOf(f)}>
                        {badge(f.name)}
                        {f.name}
                      </button>
                      <button
                        title={"Close " + f.name}
                        onClick={() => close(id)}
                      >
                        {dirty[id] ? "●" : <X />}
                      </button>
                    </div>
                  )
                );
              })}
            </div>
            {file && (
              <div className="codePath">
                Desktop <ChevronRight />
                {pathOf(file)}
              </div>
            )}
            <div
              className="monacoHost"
              ref={host}
              style={{ display: file ? "block" : "none" }}
            />
            {!file && (
              <div className="codeWelcome">
                <img src="/app_icons/vscode.png" alt="" />
                <h2>Visual Studio Code</h2>
                <p>Desktop workspace</p>
                <button onClick={() => ask("New File")}>
                  <FilePlus2 />
                  New File…
                </button>
                <button onClick={() => upload.current.click()}>
                  <Upload />
                  Open Local File…
                </button>
                <button onClick={sample}>
                  <Play />
                  Try JavaScript
                </button>
              </div>
            )}
          </div>
          {job && <Preview job={job} key={job.id} close={() => run(null)} />}
        </div>
      </div>
      <div className="codeStatus">
        <span>
          <Check />
          {message || "Desktop"}
        </span>
        <span>
          Ln {cursor.lineNumber}, Col {cursor.column}
        </span>
        <span>UTF-8</span>
        <span>{lang || "Monaco"}</span>
      </div>
      <input
        ref={upload}
        type="file"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          e.target.value = "";
          if (f.size > 3000000) return notice("Choose a text file under 3 MB.");
          await create(f.name, false, await f.text());
        }}
      />
      {dialog && (
        <div
          className="codeOverlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) prompt("");
          }}
        >
          <div role="dialog" aria-label={dialog}>
            <input
              autoFocus
              placeholder={
                creating ? dialog + " in " + folder.split("/").at(-1) : dialog
              }
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (creating) create(query, dialog === "New Folder");
                  else if (options.length) option(options[0][1]);
                }
              }}
            />
            {creating ? (
              <button onClick={() => create(query, dialog === "New Folder")}>
                <Check />
                Create in {folder.slice(root.length) || "Desktop"}
              </button>
            ) : (
              options.map(([label, fn, short]) => (
                <button key={label} onClick={() => option(fn)}>
                  {label}
                  <span>{short}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
