export const root = "C:/Users/pahae/desktop";
let connection, loader;
function database() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const req = indexedDB.open("DesktopDB", 1);
      req.onupgradeneeded = () => {
        const items = req.result.createObjectStore("items", { keyPath: "id" });
        items.createIndex("path", "path");
        items.createIndex("type", "type");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return connection;
}
export async function files() {
  const db = await database();
  return new Promise((resolve, reject) => {
    const query = db.transaction("items").objectStore("items").getAll();
    query.onerror = () => reject(query.error);
    query.onsuccess = () =>
      resolve(
        query.result
          .filter(
            (f) =>
              ["file", "folder"].includes(f.type) &&
              (f.path === root || f.path?.startsWith(root + "/")),
          )
          .sort((a, b) =>
            a.type === b.type
              ? a.name.localeCompare(b.name)
              : a.type === "folder"
                ? -1
                : 1,
          ),
      );
  });
}
export async function write(file, create = false, base) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("items", "readwrite");
    const store = tx.objectStore("items");
    function fail(message) {
      reject(new Error(message));
      tx.abort();
    }
    const req = create ? store.getAll() : store.get(file.id);
    req.onsuccess = () => {
      if (create) {
        const parent = file.ppath || file.path;
        if (
          req.result.some(
            (f) =>
              (f.type === "folder" ? f.ppath : f.path) === parent &&
              f.name.toLowerCase() === file.name.toLowerCase(),
          )
        )
          return fail("That name already exists.");
        if (
          parent !== root &&
          !req.result.some((f) => f.type === "folder" && f.path === parent)
        )
          return fail("Folder no longer exists.");
        store.add(file);
      } else {
        const saved = req.result;
        if (!saved || !saved.path?.startsWith(root))
          return fail("File moved or deleted. Download your changes.");
        if (saved.content !== base && saved.content !== file.content)
          return fail(
            "File changed in another window. Download your changes before reopening it.",
          );
        store.put({ ...saved, content: file.content });
      }
    };
    tx.onabort = () => reject(tx.error || new Error("Could not save file."));
    tx.oncomplete = () => {
      for (const name of ["desktop-files", "code-files"])
        window.dispatchEvent(new Event(name));
      resolve();
    };
  });
}
export function newEntry(name, path, folder = false, content = "") {
  const id =
    (folder ? "folder" : "file") +
    "_" +
    Date.now() +
    "_" +
    Math.random().toString(36).slice(2);
  return folder
    ? {
        id,
        name,
        type: "folder",
        path: path + "/" + name,
        ppath: path,
        icon: "/app_icons/folder.png",
      }
    : { id, name, type: "file", path, content, icon: "/app_icons/file.png" };
}
export function monaco() {
  if (!loader)
    loader = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/monaco/vs/loader.js";
      script.onload = () => {
        window.require.config({
          paths: { vs: window.location.origin + "/monaco/vs" },
        });
        window.require(
          ["vs/editor/editor.main"],
          () => resolve(window.monaco),
          reject,
        );
      };
      script.onerror = reject;
      document.head.append(script);
    });
  return loader;
}
export function pathOf(f) {
  return (f.path.slice(root.length + 1) + "/" + f.name).replace(/^\//, "");
}
export function language(name) {
  const ext = name.split(".").pop().toLowerCase();
  return (
    {
      js: "javascript",
      mjs: "javascript",
      jsx: "javascript",
      ts: "typescript",
      tsx: "typescript",
      py: "python",
      html: "html",
      htm: "html",
      css: "css",
      scss: "scss",
      json: "json",
      md: "markdown",
      sh: "shell",
      rs: "rust",
      cs: "csharp",
      cpp: "cpp",
      c: "c",
      go: "go",
      java: "java",
      dart: "dart",
      php: "php",
      sql: "sql",
      xml: "xml",
      yml: "yaml",
      yaml: "yaml",
    }[ext] || "plaintext"
  );
}
