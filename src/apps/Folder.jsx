import { read, save } from "@/windows/session";
import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Folder as FolderIcon,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  FolderOpen,
  FileText,
  Edit,
} from "lucide-react";

const Folder = ({ page, setPage, open }) => {
  const [start] = useState(() => {
    const path =
      localStorage.getItem("currentFolder") || "C:/Users/pahae/desktop";
    const old = read("folderNav", {});
    return old.currentPath === path
      ? old
      : { currentPath: path, history: [path], historyIndex: 0 };
  });
  const [currentPath, setCurrentPath] = useState(start.currentPath);
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [itemContextMenu, setItemContextMenu] = useState(null);
  const [viewMode, setViewMode] = useState("grid");
  const [history, setHistory] = useState(start.history);
  const [historyIndex, setHistoryIndex] = useState(start.historyIndex);
  const [renamingItemId, setRenamingItemId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const db = useRef(null);
  const backRef = useRef(null);
  const folderRef = useRef(null);

  useEffect(() => {
    initDB();
  }, []);

  useEffect(() => {
    save("folderNav", { currentPath, history, historyIndex });
  }, [currentPath, history, historyIndex]);
  useEffect(() => {
    if (db.current && currentPath) {
      loadItems();
    }
  }, [currentPath]);

  const initDB = async () => {
    const request = indexedDB.open("DesktopDB", 1);

    request.onerror = () => console.error("Database error");

    request.onsuccess = (e) => {
      db.current = e.target.result;
      const path = localStorage.getItem("currentFolder");
      if (path) loadItems();
    };

    request.onupgradeneeded = (e) => {
      const database = e.target.result;
      if (!database.objectStoreNames.contains("items")) {
        const objectStore = database.createObjectStore("items", {
          keyPath: "id",
        });
        objectStore.createIndex("type", "type", { unique: false });
        objectStore.createIndex("path", "path", { unique: false });
      }
    };
  };

  const loadItems = () => {
    const transaction = db.current.transaction(["items"], "readonly");
    const objectStore = transaction.objectStore("items");
    const request = objectStore.getAll();

    request.onsuccess = (e) => {
      const allItems = e.target.result;
      const folderItems = allItems.filter((item) => {
        if (item.type === "folder") {
          return (
            item.ppath ===
            (currentPath || localStorage.getItem("currentFolder"))
          );
        } else
          return (
            item.path === (currentPath || localStorage.getItem("currentFolder"))
          );
      });
      setItems(folderItems);
    };
  };

  useEffect(() => {
    function refresh() {
      if (db.current) loadItems();
    }
    window.addEventListener("code-files", refresh);
    return () => window.removeEventListener("code-files", refresh);
  }, [currentPath]);
  const saveItem = (item) => {
    const transaction = db.current.transaction(["items"], "readwrite");
    transaction.addEventListener("complete", () =>
      window.dispatchEvent(new Event("desktop-files")),
    );
    const objectStore = transaction.objectStore("items");
    objectStore.put(item);
  };

  const deleteItem = (id) => {
    const transaction = db.current.transaction(["items"], "readwrite");
    transaction.addEventListener("complete", () =>
      window.dispatchEvent(new Event("desktop-files")),
    );
    const objectStore = transaction.objectStore("items");

    const getRequest = objectStore.get(id);
    getRequest.onsuccess = (e) => {
      const item = e.target.result;
      if (!item) return;

      const getAllRequest = objectStore.getAll();
      getAllRequest.onsuccess = (event) => {
        const allItems = event.target.result;

        let toMove = new Set();
        let queue = [];

        toMove.add(item.id);
        if (item.type === "folder") queue.push(item.path);

        while (queue.length > 0) {
          const parentPath = queue.shift();

          const children = allItems.filter(
            (child) =>
              (child.ppath && child.ppath === parentPath) ||
              (child.path && child.path === parentPath),
          );

          for (const child of children) {
            if (!toMove.has(child.id)) {
              toMove.add(child.id);
              if (child.type === "folder") queue.push(child.path);
            }
          }
        }

        const BIN_PATH = "C:/Users/pahae/bin";
        const originalParent = item.ppath;

        toMove.forEach((moveId) => {
          const childReq = objectStore.get(moveId);
          childReq.onsuccess = (ev) => {
            const child = ev.target.result;
            if (!child) return;

            let relativePath = "";
            if (
              child.path &&
              originalParent &&
              child.path.startsWith(originalParent)
            ) {
              relativePath = child.path.slice(originalParent.length);
              if (relativePath.startsWith("/"))
                relativePath = relativePath.slice(1);
            }

            const newPath = `${BIN_PATH}/${relativePath}`;
            const newParent =
              newPath.substring(0, newPath.lastIndexOf("/")) || BIN_PATH;

            child.path = newPath;
            child.ppath = newParent;

            objectStore.put(child);
          };
        });

        setItems((prev) => prev.filter((i) => !toMove.has(i.id)));
        setSelectedItems((prev) => prev.filter((sid) => !toMove.has(sid)));
      };
    };
  };

  const getNextFileName = (baseName) => {
    const existing = items.filter((i) => i.name && i.name.startsWith(baseName));
    if (existing.length === 0) return baseName;

    let counter = 1;
    while (existing.some((i) => i.name === `${baseName} (${counter})`)) {
      counter++;
    }
    return `${baseName} (${counter})`;
  };

  const createFile = () => {
    const name = getNextFileName("New text document");
    const newFile = {
      id: `file_${Date.now()}`,
      type: "file",
      name,
      path: currentPath,
      content: "",
      icon: "/app_icons/file.png",
    };

    saveItem(newFile);
    setItems([...items, newFile]);
    setContextMenu(null);
  };

  const createFolder = () => {
    const name = getNextFileName("New folder");
    const newFolder = {
      id: `folder_${Date.now()}`,
      type: "folder",
      name,
      path: `${currentPath}/${name}`,
      ppath: currentPath,
      icon: "📁",
    };

    saveItem(newFolder);
    setItems([...items, newFolder]);
    setContextMenu(null);
  };

  const handleItemClick = (item, e) => {
    if (e.ctrlKey) {
      if (selectedItems.includes(item.id)) {
        setSelectedItems(selectedItems.filter((id) => id !== item.id));
      } else {
        setSelectedItems([...selectedItems, item.id]);
      }
    } else {
      setSelectedItems([item.id]);
    }
  };

  const handleItemDoubleClick = (item) => {
    if (item.type === "folder") {
      navigateToFolder(item.path);
    } else {
      localStorage.setItem("currentFile", `${item.path}/${item.name}`);
      if (item.type === "file") {
        if (
          /\.(?:[cm]?[jt]sx?|html?|css|scss|json|md|py|java|c|cpp|go|rs|php|xml|sql|ya?ml|sh|dart|vue)$/i.test(
            item.name,
          )
        )
          open("VS Code", false, item.id);
        else setPage("File");
      }
      if (item.type === "image") setPage("Image Viewer");
      if (item.type === "video") setPage("Video Player");
      if (item.type === "audio") setPage("Audio Player");
      if (item.type === "pdf") setPage("PDF Reader");
    }
  };

  const handleDelete = (item) => {
    deleteItem(item.id);
    setItems(items.filter((i) => i.id !== item.id));
    setSelectedItems(selectedItems.filter((id) => id !== item.id));
    setItemContextMenu(null);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    if (e.target === folderRef.current || e.target.closest(".folder-content")) {
      setContextMenu({ ...menuPoint(e) });
      setItemContextMenu(null);
    }
  };

  const handleItemContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setItemContextMenu({ ...menuPoint(e), item });
    setContextMenu(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);

      files.forEach((file) => {
        const reader = new FileReader();

        reader.onload = (event) => {
          const content = event.target.result || "";
          let type = "file";
          if (file.type.startsWith("image/")) type = "image";
          else if (file.type.startsWith("video/")) type = "video";
          else if (file.type.startsWith("audio/")) type = "audio";
          else if (file.type === "application/pdf") type = "pdf";

          const newFile = {
            id: `${type}_${Date.now()}_${file.name}`,
            type,
            name: file.name,
            path: currentPath,
            content,
            icon: getTypeIcon({ content, type }),
          };

          saveItem(newFile);
          setItems((prev) => [...prev, newFile]);
        };

        if (file.type.startsWith("text/") || file.type === "")
          reader.readAsText(file);
        else reader.readAsDataURL(file);
      });

      return;
    }

    const data = e.dataTransfer.getData("text/plain");
    try {
      const droppedItem = JSON.parse(data);

      if (droppedItem.type === "file") {
        const updatedItem = { ...droppedItem, path: currentPath };
        saveItem(updatedItem);
        setItems([...items, updatedItem]);
      } else if (droppedItem.type === "folder") {
        const updatedItem = {
          ...droppedItem,
          ppath: currentPath,
          path: `${currentPath}/${droppedItem.name}`,
        };
        saveItem(updatedItem);
        setItems([...items, updatedItem]);
      }
    } catch (error) {
      console.error("Could not move item:", error, data);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDragStart = (e, item) => {
    e.dataTransfer.setData("text/plain", JSON.stringify(item));
  };

  const navigateToFolder = (path) => {
    setCurrentPath(path);
    localStorage.setItem("currentFolder", path);
    const newHistory = [...history.slice(0, historyIndex + 1), path];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setItemContextMenu(null);
  };

  const goBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const path = history[newIndex];
      setCurrentPath(path);
      localStorage.setItem("currentFolder", path);
    }
  };

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const path = history[newIndex];
      setCurrentPath(path);
      localStorage.setItem("currentFolder", path);
    }
  };

  const getPathParts = () => {
    return currentPath.split("/").filter((p) => p);
  };

  useEffect(() => {
    const handleClick = () => {
      setContextMenu(null);
      setItemContextMenu(null);
    };

    window.addEventListener("click", handleClick);

    return () => {
      window.removeEventListener("click", handleClick);
    };
  }, []);

  const handleItemRename = (item) => {
    if (item.type === "app" || item.type === "myfolder") {
      alert("System shortcuts cannot be renamed.");
      return;
    }
    setRenamingItemId(item.id);
    setRenameValue(item.name);
    setItemContextMenu(null);
  };

  const finishRename = (item) => {
    const newName = renameValue.trim();
    if (!newName || newName === item.name) {
      setRenamingItemId(null);
      return;
    }

    const oldPath = item.path;
    const newPath = `C:/Users/pahae/desktop/${newName}`;

    const updatedItem = {
      ...item,
      name: newName,
      path: item.type === "folder" ? newPath : oldPath,
    };
    saveItem(updatedItem);

    if (item.type === "folder") {
      const transaction = db.current.transaction(["items"], "readwrite");
      transaction.addEventListener("complete", () =>
        window.dispatchEvent(new Event("desktop-files")),
      );
      const objectStore = transaction.objectStore("items");
      const getAllRequest = objectStore.getAll();

      getAllRequest.onsuccess = (e) => {
        const allItems = e.target.result;

        const childrenToUpdate = allItems.filter(
          (child) =>
            child.ppath?.startsWith(oldPath) || child.path?.startsWith(oldPath),
        );

        childrenToUpdate.forEach((child) => {
          const updatedChild = { ...child };

          if (updatedChild.path && updatedChild.path.startsWith(oldPath)) {
            updatedChild.path = updatedChild.path.replace(oldPath, newPath);
          }
          if (updatedChild.ppath && updatedChild.ppath.startsWith(oldPath)) {
            updatedChild.ppath = updatedChild.ppath.replace(oldPath, newPath);
          }

          objectStore.put(updatedChild);
        });

        setItems((prevItems) =>
          prevItems.map((i) => {
            if (i.id === item.id) return updatedItem;
            const match = childrenToUpdate.find((c) => c.id === i.id);
            return match ? { ...i, path: match.path, ppath: match.ppath } : i;
          }),
        );
      };
    } else {
      setItems((prevItems) =>
        prevItems.map((i) => (i.id === item.id ? updatedItem : i)),
      );
    }

    setRenamingItemId(null);
    setRenameValue("");
  };

  const getTypeIcon = (item) => {
    let icon = "";
    switch (item.type) {
      case "pdf":
        icon = "/app_icons/pdf.svg";
        break;
      case "folder":
        icon = "/app_icons/folder.png";
        break;
      case "file":
        icon = "/app_icons/file.png";
        break;
      case "image":
        icon = item.content;
        break;
      case "video":
        icon = "/app_icons/video.png";
        break;
      case "audio":
        icon = "/app_icons/audio.png";
        break;
    }
    return icon;
  };

  return (
    <div
      className="w-full h-full fileShell flex flex-col"
      onClick={() => {
        setContextMenu(null);
        setItemContextMenu(null);
      }}
    >
      <div className="fileToolbar border-b border-line px-4 py-3 flex items-center gap-3">
        <button
          title="Back"
          onClick={goBack}
          ref={backRef}
          disabled={historyIndex <= 0}
          className="p-2 rounded hover:bg-blue-100 dark:hover:bg-blue-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          title="Forward"
          onClick={goForward}
          disabled={historyIndex >= history.length - 1}
          className="p-2 rounded hover:bg-blue-100 dark:hover:bg-blue-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight size={20} />
        </button>
        <button
          onClick={() => navigateToFolder("C:/Users/pahae/desktop")}
          className="p-2 rounded hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
        >
          <Home size={20} />
        </button>

        <div className="flex-1 bg-surface dark:bg-surface-dark rounded px-4 py-2 flex items-center gap-2 border border-line dark:border-line-dark">
          <FolderOpen size={16} className="text-blue-400" />
          <div className="flex items-center gap-1 text-sm">
            {getPathParts().map((part, index) => (
              <React.Fragment key={index}>
                <span
                  className="hover:text-blue-400 cursor-pointer transition-colors"
                  onClick={() => {
                    const path = getPathParts()
                      .slice(0, index + 1)
                      .join("/");
                    navigateToFolder(path);
                  }}
                >
                  {part}
                </span>
                {index < getPathParts().length - 1 && (
                  <span className="text-[#555]">/</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <button
          onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          className="p-2 rounded hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
        >
          {viewMode === "list" ? <LayoutGrid size={20} /> : <List size={20} />}
        </button>
      </div>

      <div
        ref={folderRef}
        className="flex-1 overflow-auto folder-content p-6"
        onContextMenu={handleContextMenu}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => setSelectedItems([])}
      >
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-3"
              : "flex flex-col gap-1"
          }
        >
          {items.map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => handleDragStart(e, item)}
              onClick={(e) => {
                e.stopPropagation();
                handleItemClick(item, e);
              }}
              onTouchEnd={() => handleItemDoubleClick(item)}
              onDoubleClick={() => handleItemDoubleClick(item)}
              onContextMenu={(e) => handleItemContextMenu(e, item)}
              className={`
                                ${
                                  viewMode === "grid"
                                    ? "flex flex-col items-center gap-2 p-4 rounded-lg cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                                    : "flex items-center gap-3 p-2 rounded cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                                }
                                ${selectedItems.includes(item.id) ? "bg-blue-100 dark:bg-blue-900" : ""}
                            `}
            >
              <img
                src={getTypeIcon(item)}
                size={viewMode === "grid" ? 48 : 24}
                className="text-blue-400 w-14 h-14"
              />
              <span
                className={`${viewMode === "grid" ? "text-sm text-center" : "text-sm"} break-words`}
              >
                {renamingItemId === item.id ? (
                  <textarea
                    value={renameValue}
                    autoFocus
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => finishRename(item)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") {
                        e.preventDefault();
                        finishRename(item);
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setRenamingItemId(null);
                      }
                    }}
                    className="font-semibold text-center px-1 w-full"
                  />
                ) : item.name.length > 13 ? (
                  item.name.slice(0, 9) + "..."
                ) : (
                  item.name
                )}
              </span>
            </div>
          ))}
        </div>

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-[#555]">
            <FolderOpen size={64} className="mb-4" />
            <p className="text-lg">This folder is empty</p>
          </div>
        )}
      </div>

      {contextMenu && (
        <div
          className="fixed bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-lg shadow-2xl py-2 z-50 min-w-[200px]"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="px-4 py-2 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer flex items-center gap-3"
            onClick={createFile}
          >
            <FileText size={16} />
            <span>New file</span>
          </div>
          <div
            className="px-4 py-2 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer flex items-center gap-3"
            onClick={createFolder}
          >
            <FolderIcon size={16} />
            <span>New folder</span>
          </div>
        </div>
      )}

      {itemContextMenu && (
        <div
          className="fixed bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-lg shadow-2xl py-2 z-50 min-w-[200px]"
          style={{
            left: `${itemContextMenu.x}px`,
            top: `${itemContextMenu.y}px`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="px-4 py-2 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer flex items-center gap-3"
            onClick={() => handleItemDoubleClick(itemContextMenu.item)}
          >
            <FolderOpen size={16} />
            <span>Open</span>
          </div>
          <div
            className="px-4 py-2 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer flex items-center gap-3"
            onClick={() => handleItemRename(itemContextMenu.item)}
          >
            <Edit size={16} />
            <span>Rename</span>
          </div>
          <div
            className="px-4 py-2 hover:bg-red-900 hover:bg-opacity-20 cursor-pointer flex items-center gap-3 text-red-400"
            onClick={() => handleDelete(itemContextMenu.item)}
          >
            <Trash2 size={16} />
            <span>Delete</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Folder;

function menuPoint(e) {
  const b = e.currentTarget.closest(".content").getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(b.width - 205, e.clientX - b.left)),
    y: Math.max(0, Math.min(b.height - 150, e.clientY - b.top)),
  };
}
