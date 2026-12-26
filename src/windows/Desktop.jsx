import React, { useState, useEffect, useRef, useMemo } from "react";
import { desktopApps } from "@/utils/apps";
import { useRouter } from "next/router";

const PAD = 16;
const INSET = 4;
const TASKBAR_H = 56;

const BASE_CELL = {
  small: { w: 84, h: 84 },
  medium: { w: 94, h: 98 },
  large: { w: 128, h: 128 },
};
const ICON_NORMAL = {
  small: { icon: "w-8 h-8", text: "text-[10px]" },
  medium: { icon: "w-12 h-12", text: "text-xs" },
  large: { icon: "w-16 h-16", text: "text-sm" },
};
const ICON_COMPACT = {
  small: { icon: "w-7 h-7", text: "text-[9px]" },
  medium: { icon: "w-10 h-10", text: "text-[10px]" },
  large: { icon: "w-12 h-12", text: "text-xs" },
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const computeGrid = (width, height, iconSize) => {
  const scale = width < 400 ? 0.8 : width < 640 ? 0.9 : 1;
  const base = BASE_CELL[iconSize] || BASE_CELL.medium;
  const cellW = Math.round(base.w * scale);
  const cellH = Math.round(base.h * scale);
  return {
    cellW,
    cellH,
    compact: width < 640,
    cols: Math.max(1, Math.floor((width - PAD * 2) / cellW)),
    rows: Math.max(1, Math.floor((height - TASKBAR_H - PAD * 2) / cellH)),
  };
};

const sameGrid = (a, b) =>
  a.cols === b.cols &&
  a.rows === b.rows &&
  a.cellW === b.cellW &&
  a.cellH === b.cellH &&
  a.compact === b.compact;

const findFreeCell = (list, g) => {
  const taken = new Set(list.map((i) => `${i.gridX},${i.gridY}`));
  for (let x = 0; x < g.cols; x++) {
    for (let y = 0; y < g.rows; y++) {
      if (!taken.has(`${x},${y}`)) return { x, y };
    }
  }
  let col = g.cols;
  while (taken.has(col + ",0")) col++;
  return { x: col, y: 0 };
};

const fitItems = (list, g) => {
  const inBounds = (i) =>
    Number.isInteger(i.gridX) &&
    Number.isInteger(i.gridY) &&
    i.gridX >= 0 &&
    i.gridY >= 0 &&
    i.gridX < g.cols &&
    i.gridY < g.rows;

  const taken = new Set();
  const pending = [];
  list.forEach((item) => {
    const key = `${item.gridX},${item.gridY}`;
    if (inBounds(item) && !taken.has(key)) taken.add(key);
    else pending.push(item.id);
  });
  if (pending.length === 0) return list;

  const moved = {};
  pending.forEach((id) => {
    let spot = null;
    for (let x = 0; x < g.cols && !spot; x++) {
      for (let y = 0; y < g.rows && !spot; y++) {
        if (!taken.has(`${x},${y}`)) spot = { x, y };
      }
    }
    if (!spot) {
      let col = g.cols;
      while (taken.has(col + ",0")) col++;
      spot = { x: col, y: 0 };
    }
    taken.add(`${spot.x},${spot.y}`);
    moved[id] = spot;
  });
  return list.map((item) =>
    moved[item.id]
      ? { ...item, gridX: moved[item.id].x, gridY: moved[item.id].y }
      : item,
  );
};

const Desktop = ({ page, setPage, __SPEECH__ }) => {
  const router = useRouter();
  const { safeMode } = router.query;
  const [stored, setItems] = useState([]);
  const [dragView, renderDrag] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [contextMenu, setContextMenu] = useState(null);
  const [itemContextMenu, setItemContextMenu] = useState(null);
  const [selecting, setSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState(null);
  const [selectionBox, setSelectionBox] = useState(null);
  const [iconSize, setIconSize] = useState("medium");
  const [renamingItemId, setRenamingItemId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [grid, setGrid] = useState({
    cols: 12,
    rows: 8,
    cellW: 104,
    cellH: 108,
    compact: false,
  });
  const gridRef = useRef({
    cols: 12,
    rows: 8,
    cellW: 104,
    cellH: 108,
    compact: false,
  });
  const lastOpenRef = useRef(0);

  const desktopRef = useRef(null);
  const db = useRef(null);

  const items = useMemo(
    () => dragView || fitItems(stored, grid),
    [stored, grid, dragView],
  );
  const ICON_SIZES = grid.compact ? ICON_COMPACT : ICON_NORMAL;
  const { cellW, cellH } = grid;

  useEffect(() => {
    const el = desktopRef.current;
    if (!el) return;

    let timer;
    const update = () => {
      const g = computeGrid(
        el.clientWidth,
        el.clientHeight + TASKBAR_H,
        iconSize,
      );
      gridRef.current = g;
      setGrid((prev) => (sameGrid(prev, g) ? prev : g));
    };

    update();
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(update, 110);
    };
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(schedule)
        : null;
    observer?.observe(el);
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
    };
  }, [iconSize]);

  useEffect(() => {
    setSelectedItems([]);
  }, [page]);
  useEffect(() => {
    let alive = true;
    const savedSize = localStorage.getItem("iconSize");
    if (Object.hasOwn(BASE_CELL, savedSize)) setIconSize(savedSize);
    const refresh = () => {
      if (db.current) loadItems();
    };
    window.addEventListener("desktop-files", refresh);
    initDB(() => alive);
    return () => {
      alive = false;
      window.removeEventListener("desktop-files", refresh);
      db.current?.close();
      db.current = null;
    };
  }, []);
  const initDB = (alive) => {
    const request = indexedDB.open("DesktopDB", 1);

    request.onerror = () =>
      setItems(
        desktopApps.map((a, i) => ({ ...a, type: "app", gridX: 0, gridY: i })),
      );

    request.onsuccess = (e) => {
      if (!alive()) {
        e.target.result.close();
        return;
      }
      db.current = e.target.result;
      loadItems();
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
      if (!db.current) return;
      const all = e.target.result;
      const root = "C:/Users/pahae/desktop";
      const files = all.filter(
        (i) =>
          !["app", "myfolder"].includes(i.type) &&
          (i.type === "folder" ? i.ppath : i.path) === root,
      );
      const apps = desktopApps.map((app, index) => {
        const saved =
          all.find((i) => i.type === "app" && i.id === app.id) ||
          (app.id === "Pahae AI" &&
            all.find((i) => i.type === "app" && i.id === "Projects"));
        return {
          ...app,
          type: "app",
          gridX: saved?.gridX ?? 0,
          gridY: saved?.gridY ?? index,
        };
      });
      const ordered = [...apps, ...files];

      const occupied = new Set();
      const needsSlot = [];
      const savedIds = new Set(all.map((i) => i.id));
      const priority = ordered
        .slice()
        .sort(
          (a, b) => Number(savedIds.has(b.id)) - Number(savedIds.has(a.id)),
        );
      for (const item of priority) {
        const cell = item.gridX + "," + item.gridY;
        if (
          !Number.isInteger(item.gridX) ||
          !Number.isInteger(item.gridY) ||
          item.gridX < 0 ||
          item.gridY < 0 ||
          occupied.has(cell)
        )
          needsSlot.push(item);
        else occupied.add(cell);
      }
      const assigned = ordered.filter((item) => !needsSlot.includes(item));
      for (const item of fitItems(assigned, gridRef.current)) {
        occupied.add(item.gridX + "," + item.gridY);
      }
      if (needsSlot.length) {
        const store = db.current
          .transaction("items", "readwrite")
          .objectStore("items");
        for (const item of needsSlot) {
          let n = 0,
            x,
            y;
          do {
            x = Math.floor(n / gridRef.current.rows);
            y = n++ % gridRef.current.rows;
          } while (occupied.has(x + "," + y));
          occupied.add(x + "," + y);
          item.gridX = x;
          item.gridY = y;
          store.put(item);
        }
      }
      setItems(ordered);
    };
  };
  const saveItem = (item) => {
    const transaction = db.current.transaction(["items"], "readwrite");
    const objectStore = transaction.objectStore("items");
    objectStore.put(item);
  };

  const deleteItem = (id) => {
    const transaction = db.current.transaction(["items"], "readwrite");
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
      path: "C:/Users/pahae/desktop",
      content: "",
      icon: "/app_icons/file.png",
      gridX: 0,
      gridY: 0,
    };

    const emptyPos = findEmptyPosition();
    newFile.gridX = emptyPos.x;
    newFile.gridY = emptyPos.y;

    saveItem(newFile);
    setItems((prev) => [...prev, newFile]);
    setContextMenu(null);
    setRenameValue(name);
    setRenamingItemId(newFile.id);
  };

  const createFolder = () => {
    const name = getNextFileName("New folder");
    const newFolder = {
      id: `folder_${Date.now()}`,
      type: "folder",
      name,
      path: `C:/Users/pahae/desktop/${name}`,
      ppath: "C:/Users/pahae/desktop",
      icon: "/app_icons/folder.png",
      gridX: 0,
      gridY: 0,
    };

    const emptyPos = findEmptyPosition();
    newFolder.gridX = emptyPos.x;
    newFolder.gridY = emptyPos.y;

    saveItem(newFolder);
    setItems((prev) => [...prev, newFolder]);
    setContextMenu(null);
    setRenameValue(name);
    setRenamingItemId(newFolder.id);
  };

  const findEmptyPosition = () => findFreeCell(items, gridRef.current);

  const dragBase = useRef(null);
  const preview = useRef(null);
  const handleMouseDown = (e, item) => {
    if (e.button === 2) return;

    e.stopPropagation();

    if (e.target.closest("textarea")) return;
    if (e.ctrlKey || e.metaKey) {
      setSelectedItems((prev) =>
        prev.includes(item.id)
          ? prev.filter((id) => id !== item.id)
          : [...prev, item.id],
      );
      return;
    }
    if (!selectedItems.includes(item.id)) setSelectedItems([item.id]);
    dragBase.current = items;
    preview.current = null;
    setDragging(item.id);
    const rect = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseMove = (e) => {
    if (dragging) {
      const rect = desktopRef.current.getBoundingClientRect();
      const x =
        e.clientX - rect.left + desktopRef.current.scrollLeft - dragOffset.x;
      const y = e.clientY - rect.top - dragOffset.y;

      const g = gridRef.current;
      const gridX = clamp(
        Math.round((x - PAD - INSET) / g.cellW),
        0,
        g.cols - 1,
      );
      const gridY = clamp(
        Math.round((y - PAD - INSET) / g.cellH),
        0,
        g.rows - 1,
      );

      const draggedItems =
        selectedItems.length > 1 && selectedItems.includes(dragging)
          ? selectedItems
          : [dragging];

      const base = dragBase.current;
      if (!base) return;
      const origin = base.find((i) => i.id === dragging);
      const dx = gridX - origin.gridX,
        dy = gridY - origin.gridY;
      if (preview.current?.dx === dx && preview.current?.dy === dy) return;
      const selected = base.filter((item) => draggedItems.includes(item.id));
      const stationary = base.filter((item) => !draggedItems.includes(item.id));
      const folder = stationary.find(
        (i) => i.type === "folder" && i.gridX === gridX && i.gridY === gridY,
      );
      const moved = selected.map((i) => ({
        ...i,
        gridX: clamp(i.gridX + dx, 0, g.cols - 1),
        gridY: clamp(i.gridY + dy, 0, g.rows - 1),
      }));
      const next = fitItems([...moved, ...stationary], g);
      preview.current = { dx, dy, next, selected, folder };
      renderDrag(next);
    } else if (selecting && selectionStart) {
      const rect = desktopRef.current.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;

      setSelectionBox({
        left: Math.min(selectionStart.x, currentX),
        top: Math.min(selectionStart.y, currentY),
        width: Math.abs(currentX - selectionStart.x),
        height: Math.abs(currentY - selectionStart.y),
      });

      const selected = items
        .filter((item) => {
          const itemX = PAD + item.gridX * cellW;
          const itemY = PAD + item.gridY * cellH;
          const itemRight = itemX + cellW;
          const itemBottom = itemY + cellH;

          const boxLeft = Math.min(selectionStart.x, currentX);
          const boxTop = Math.min(selectionStart.y, currentY);
          const boxRight = boxLeft + Math.abs(currentX - selectionStart.x);
          const boxBottom = boxTop + Math.abs(currentY - selectionStart.y);

          return !(
            itemRight < boxLeft ||
            itemX > boxRight ||
            itemBottom < boxTop ||
            itemY > boxBottom
          );
        })
        .map((item) => item.id);

      setSelectedItems(selected);
    }
  };

  const handleMouseUp = () => {
    const drop = preview.current;
    if (dragging && drop && db.current) {
      if (drop.folder && drop.selected.every((i) => i.type !== "app")) {
        renderDrag(null);
        drop.selected.forEach((item) => moveFolder(item, drop.folder));
        setSelectedItems([]);
      } else {
        const store = db.current
          .transaction("items", "readwrite")
          .objectStore("items");
        const changed = new Map();
        for (const item of drop.next) {
          const old = dragBase.current.find((i) => i.id === item.id);
          if (old?.gridX === item.gridX && old?.gridY === item.gridY) continue;
          changed.set(item.id, item);
          if (item.type === "app") {
            store.put(item);
            continue;
          }
          const req = store.get(item.id);
          req.onsuccess = () => {
            if (req.result)
              store.put({
                ...req.result,
                gridX: item.gridX,
                gridY: item.gridY,
              });
          };
        }
        setItems((prev) => prev.map((i) => changed.get(i.id) || i));
      }
    }
    renderDrag(null);
    preview.current = null;
    dragBase.current = null;
    setDragging(null);
    setSelecting(false);
    setSelectionStart(null);
    setSelectionBox(null);
  };

  const handleDesktopMouseDown = (e) => {
    if (e.button === 0 && e.target === desktopRef.current) {
      setSelectedItems([]);
      const rect = desktopRef.current.getBoundingClientRect();
      setSelectionStart({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      setSelecting(true);
    }
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    setContextMenu({
      x: clamp(e.clientX, 0, window.innerWidth - 200),
      y: clamp(e.clientY, 0, window.innerHeight - 260),
      flip: e.clientX > window.innerWidth - 420,
    });
    setItemContextMenu(null);
  };

  const handleItemContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setItemContextMenu({
      x: clamp(e.clientX, 0, window.innerWidth - 170),
      y: clamp(e.clientY, 0, window.innerHeight - 190),
      item,
    });
    setContextMenu(null);
  };

  const handleItemClick = (item) => {
    setItemContextMenu(null);
    if (
      item.type === "file" &&
      /\.(?:[cm]?[jt]sx?|html?|css|scss|json|md|py|java|c|cpp|go|rs|php|xml|sql|ya?ml|sh|dart|vue)$/i.test(
        item.name,
      )
    ) {
      setPage("VS Code", false, item.id);
      return;
    }

    if (item.id === "Portfolio") {
      router.push("/portfolio");
    } else if (item.type === "app") {
      setPage(item.id);
    } else if (item.type === "folder") {
      localStorage.setItem("currentFolder", item.path);
      setPage("Folder");
    } else {
      localStorage.setItem("currentFile", `${item.path}/${item.name}`);
      if (item.type === "file") setPage("File");
      if (item.type === "image") setPage("Image Viewer");
      if (item.type === "video") setPage("Video Player");
      if (item.type === "audio") setPage("Audio Player");
      if (item.type === "pdf") setPage("PDF Reader");
      if (item.type === "myfolder") setPage(item.name);
    }
  };

  const openItem = (item) => {
    const now = Date.now();
    if (
      lastOpenRef.current?.id === item.id &&
      now - lastOpenRef.current.time < 180
    )
      return;
    lastOpenRef.current = { id: item.id, time: now };
    handleItemClick(item);
  };

  const handleDelete = (item) => {
    if (item.type === "app" || item.type === "myfolder") {
      alert("System shortcuts cannot be deleted.");
      return;
    }

    deleteItem(item.id);
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setSelectedItems(selectedItems.filter((id) => id !== item.id));
    setItemContextMenu(false);
  };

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
      const objectStore = transaction.objectStore("items");
      const getAllRequest = objectStore.getAll();

      getAllRequest.onsuccess = (e) => {
        const allItems = e.target.result;

        const childrenToUpdate = allItems.filter((child) =>
          [child.ppath, child.path].some(
            (v) => v === oldPath || v?.startsWith(oldPath + "/"),
          ),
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

  const handleKeyDown = (e) => {
    if (e.target.closest(".codeApp")) return;
    if (e.target.closest("input,textarea,.frame,.panelOS,.bar")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a" && !page) {
      e.preventDefault();
      setSelectedItems(items.map((i) => i.id));
      return;
    }
    if (e.key === "Escape") {
      setSelectedItems([]);
      setContextMenu(null);
      setItemContextMenu(null);
      return;
    }
    if (e.key === "Delete" && selectedItems.length > 0) {
      selectedItems.forEach((id) => {
        const item = items.find((i) => i.id === id);
        if (item && item.type !== "app") {
          handleDelete(item);
        } else if (item && (item.type === "app" || item.type === "myfolder")) {
          alert("System shortcuts cannot be deleted.");
        }
      });
    }
    if (e.key === "F2" && selectedItems.length > 0) {
      selectedItems.forEach((id) => {
        const item = items.find((i) => i.id === id);
        if (item && item.type !== "app") {
          handleItemRename(item);
        } else if (item && (item.type === "app" || item.type === "myfolder")) {
          alert("System shortcuts cannot be changed.");
        }
      });
    }
    if (e.key === "Enter" && selectedItems.length > 0) {
      selectedItems.forEach((id) => {
        const item = items.find((i) => i.id === id);
        handleItemClick(item);
      });
    }
  };

  const handleRefresh = () => {
    loadItems();
    setContextMenu(null);
  };

  const handleIconSizeChange = (size) => {
    setIconSize(size);
    localStorage.setItem("iconSize", size);
  };

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    dragging,
    selecting,
    selectionStart,
    items,
    selectedItems,
    page,
    dragOffset,
  ]);

  useEffect(() => {
    const handleClick = () => {
      setContextMenu(null);
      setItemContextMenu(null);
    };
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    const currentPath = "C:/Users/pahae/desktop";

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      const reserved = [...items];

      files.forEach((file) => {
        const reader = new FileReader();

        reader.onload = (event) => {
          const content = event.target.result || "";
          let type = "file";
          if (file.type.startsWith("image/")) type = "image";
          else if (file.type.startsWith("video/")) type = "video";
          else if (file.type.startsWith("audio/")) type = "audio";
          else if (file.type === "application/pdf") type = "pdf";

          const emptyPos = findFreeCell(reserved, gridRef.current);

          const newFile = {
            gridX: emptyPos.x,
            gridY: emptyPos.y,
            id: `${type}_${Date.now()}_${file.name}`,
            type,
            name: file.name,
            path: currentPath,
            content,
            icon: getTypeIcon({ content, type }),
          };

          reserved.push(newFile);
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

  const moveFolder = (draggedItem, targetFolder) => {
    if (draggedItem.id === targetFolder.id) return;

    const transaction = db.current.transaction(["items"], "readwrite");
    const objectStore = transaction.objectStore("items");
    const getAllRequest = objectStore.getAll();

    if (draggedItem.type !== "folder") {
      const updatedItem = { ...draggedItem, path: targetFolder.path };
      objectStore.put(updatedItem);
      loadItems();
      return;
    }

    if (
      targetFolder.path &&
      targetFolder.path.startsWith(draggedItem.path + "/")
    ) {
      alert("You cannot move a folder inside itself.");
      return;
    }

    getAllRequest.onsuccess = (e) => {
      const allItems = e.target.result;

      const oldPath = draggedItem.path;
      const newPath = `${targetFolder.path}/${draggedItem.name}`;
      const newPPath = targetFolder.path;

      const updatedDraggedItem = {
        ...draggedItem,
        path: newPath,
        ppath: newPPath,
      };
      objectStore.put(updatedDraggedItem);

      const updateChildren = (parentPath, newParentPath) => {
        const children = allItems.filter(
          (item) =>
            (item.ppath && item.ppath === parentPath) ||
            (item.path && item.path === parentPath && item.type !== "folder"),
        );

        children.forEach((child) => {
          const updatedChild = { ...child };

          if (child.type === "folder") {
            const oldChildPath = child.path;
            const newChildPath = `${newParentPath}/${child.name}`;

            updatedChild.path = newChildPath;
            updatedChild.ppath = newParentPath;

            objectStore.put(updatedChild);

            updateChildren(oldChildPath, newChildPath);
          } else {
            updatedChild.path = newParentPath;
            objectStore.put(updatedChild);
          }
        });
      };

      updateChildren(oldPath, newPath);

      transaction.oncomplete = () => {
        loadItems();
      };
    };

    getAllRequest.onerror = () => {
      console.error("Could not load items");
    };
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
      case "myfolder":
        icon = "/app_icons/folder.png";
        break;
    }
    return icon;
  };

  const downloadFolderAsZip = async (folder) => {
    const transaction = db.current.transaction(["items"], "readonly");
    const objectStore = transaction.objectStore("items");
    const getAllRequest = objectStore.getAll();

    getAllRequest.onsuccess = async (e) => {
      const allItems = e.target.result;
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();

      const addToZip = (parentPath, zipFolder) => {
        const children = allItems.filter((item) => {
          if (item.type === "folder") {
            return item.ppath === parentPath;
          }
          return item.path === parentPath;
        });

        children.forEach((child) => {
          if (child.type === "folder") {
            const subFolder = zipFolder.folder(child.name);
            addToZip(child.path, subFolder);
          } else if (child.type === "file") {
            zipFolder.file(child.name, child.content || "");
          } else if (
            child.type === "image" ||
            child.type === "video" ||
            child.type === "audio" ||
            child.type === "pdf"
          ) {
            try {
              const base64Data = child.content.includes(",")
                ? child.content.split(",")[1]
                : child.content;
              zipFolder.file(child.name, base64Data, { base64: true });
            } catch (error) {
              console.error(`Could not add ${child.name}:`, error);
            }
          }
        });
      };
      addToZip(folder.path, zip);

      try {
        const blob = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${folder.name}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setItemContextMenu(null);
      } catch (error) {
        console.error("Could not create archive:", error);
        alert("Could not create ZIP archive");
      }
    };

    getAllRequest.onerror = () => {
      console.error("Could not load items");
      alert("Could not retrieve files");
    };
  };

  return (
    <div
      ref={desktopRef}
      className="fixed inset-x-0 top-0 bottom-[var(--bar)] overflow-x-auto overflow-y-hidden"
      onContextMenu={handleContextMenu}
      onMouseDown={handleDesktopMouseDown}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      style={{ cursor: selecting ? "crosshair" : "default" }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={`shortcut absolute flex justify-start items-center flex-col gap-1 pt-1 cursor-pointer hover:bg-blue-500/20 transition-colors ${
            selectedItems.includes(item.id)
              ? "bg-blue-500/40 border-1 border-blue-500"
              : ""
          }`}
          style={{
            left: `${PAD + item.gridX * cellW + INSET}px`,
            top: `${PAD + item.gridY * cellH + INSET}px`,
            width: `${cellW - INSET * 2}px`,
            height: `${cellH - INSET * 2}px`,
          }}
          onMouseDown={(e) => handleMouseDown(e, item)}
          onContextMenu={(e) => handleItemContextMenu(e, item)}
          onDoubleClick={(e) => {
            if (!e.ctrlKey && !e.metaKey) openItem(item);
          }}
          onTouchEnd={() => openItem(item)}
          role="button"
          aria-pressed={selectedItems.includes(item.id)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !renamingItemId) {
              e.stopPropagation();
              openItem(item);
            }
          }}
          draggable="false"
        >
          {item.icon && typeof item.icon === "string" ? (
            <img
              src={item.icon}
              alt={item.title}
              className={`${ICON_SIZES[iconSize].icon} object-contain`}
              draggable="false"
            />
          ) : (
            <div
              className={`${ICON_SIZES[iconSize].icon} flex items-center justify-center text-4xl`}
            >
              {item.icon}
            </div>
          )}
          <p
            className={`${ICON_SIZES[iconSize].text} text-white font-semibold text-center px-1 break-words max-w-full leading-tight`}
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
                className="text-white font-semibold text-center px-1 w-full"
              />
            ) : item.name ? (
              item.name.length > 13 ? (
                item.name.slice(0, 9) + "..."
              ) : (
                item.name
              )
            ) : item.title ? (
              item.title.length > 13 ? (
                item.title.slice(0, 9) + "..."
              ) : (
                item.title
              )
            ) : (
              ""
            )}
          </p>
        </div>
      ))}

      {selectionBox && (
        <div
          className="absolute border-1 border-blue-500 bg-blue-500/20 pointer-events-none"
          style={{
            left: `${selectionBox.left}px`,
            top: `${selectionBox.top}px`,
            width: `${selectionBox.width}px`,
            height: `${selectionBox.height}px`,
          }}
        />
      )}

      {contextMenu && (
        <div
          className="desktopMenu absolute bg-slate-900 text-gray-100 rounded-lg shadow-xl py-1 z-50 min-w-[180px] border border-gray-700"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative group">
            <div className="px-4 py-2 hover:bg-gray-800 cursor-pointer flex justify-between items-center transition-colors duration-200">
              View
              <span className="ml-auto text-white text-xl">›</span>
            </div>
            <div
              className={`absolute ${contextMenu.flip ? "right-[105%]" : "left-[105%]"} top-0 bg-slate-900 rounded-lg shadow-xl py-1 border border-gray-700 opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all duration-200`}
            >
              <div
                className="px-4 py-2 hover:bg-gray-800 cursor-pointer whitespace-nowrap transition-colors duration-150"
                onClick={() => handleIconSizeChange("small")}
              >
                Small icons
              </div>
              <div
                className="px-4 py-2 hover:bg-gray-800 cursor-pointer whitespace-nowrap transition-colors duration-150"
                onClick={() => handleIconSizeChange("medium")}
              >
                Medium icons
              </div>
              <div
                className="px-4 py-2 hover:bg-gray-800 cursor-pointer whitespace-nowrap transition-colors duration-150"
                onClick={() => handleIconSizeChange("large")}
              >
                Large icons
              </div>
            </div>
          </div>

          <div
            className="px-4 py-2 hover:bg-gray-800 cursor-pointer transition-colors duration-200"
            onClick={handleRefresh}
          >
            Refresh
          </div>

          <div className="relative group">
            <div className="px-4 py-2 hover:bg-gray-800 cursor-pointer flex justify-between items-center transition-colors duration-200">
              New
              <span className="ml-auto text-white text-xl">›</span>
            </div>
            <div
              className={`absolute ${contextMenu.flip ? "right-[105%]" : "left-[105%]"} top-0 bg-slate-900 rounded-lg shadow-xl py-1 border border-gray-700 opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all duration-200`}
            >
              <div
                className="px-4 py-2 hover:bg-gray-800 cursor-pointer whitespace-nowrap transition-colors duration-150"
                onClick={createFile}
              >
                Text document
              </div>
              <div
                className="px-4 py-2 hover:bg-gray-800 cursor-pointer whitespace-nowrap transition-colors duration-150"
                onClick={createFolder}
              >
                Folder
              </div>
            </div>
          </div>

          <div
            className="px-4 py-2 hover:bg-gray-800 cursor-pointer transition-colors duration-200"
            onClick={() => {
              setPage("This PC");
              setContextMenu(null);
            }}
          >
            Settings
          </div>

          <div
            className="px-4 py-2 hover:bg-gray-800 cursor-pointer transition-colors duration-200"
            onClick={() => {
              setPage("Terminal");
              setContextMenu(null);
            }}
          >
            Open Terminal here
          </div>
        </div>
      )}

      {itemContextMenu && (
        <div
          className="desktopMenu absolute bg-slate-900 rounded-lg shadow-xl py-1 border border-gray-700 text-white z-50"
          style={{
            left: `${itemContextMenu.x}px`,
            top: `${itemContextMenu.y}px`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="px-4 py-2 hover:bg-gray-700 cursor-pointer"
            onClick={() => handleItemClick(itemContextMenu.item)}
          >
            Open
          </div>
          {itemContextMenu.item.type === "file" && (
            <div
              className="px-4 py-2 hover:bg-gray-700 cursor-pointer"
              onClick={() => {
                setPage("VS Code", false, itemContextMenu.item.id);
                setItemContextMenu(null);
              }}
            >
              Open with VS Code
            </div>
          )}
          <div
            className="px-4 py-2 hover:bg-gray-700 cursor-pointer"
            onClick={() => handleItemRename(itemContextMenu.item)}
          >
            Rename
          </div>
          {(itemContextMenu.item.type === "folder" ||
            itemContextMenu.item.type === "myfolder") && (
            <div
              className="px-4 py-2 hover:bg-gray-700 cursor-pointer"
              onClick={() => {
                downloadFolderAsZip(itemContextMenu.item);
                setItemContextMenu(null);
              }}
            >
              Download
            </div>
          )}
          <div
            className="px-4 py-2 hover:bg-gray-700 cursor-pointer"
            onClick={() => handleDelete(itemContextMenu.item)}
          >
            Delete
          </div>
        </div>
      )}
      {safeMode && (
        <div
          className="fixed bottom-14 right-0 z-50 bg-gray-500 text-white font-semibold"
          onClick={() => router.push("____Shutdown")}
        >
          Safe Mode
        </div>
      )}
    </div>
  );
};

export default Desktop;
