export const systemInfo = {
  edition: "PahaeOS 11 Pro",
  version: "23H2",
  build: "22631.4602",
  experience: "Feature Experience Pack 1000.22700.1055.0",
  processor: "AOT(R) Core(TM) i9-14900K @ 3.20GHz",
  cores: "24 cores, 32 logical processors",
  installedRom: "512.0 TB",
  installedRam: "64.0 GB",
  usableRam: "63.8 GB",
  systemType: "64-bit operating system, x64-based processor",
  computerName: "DESKTOP-WORKSTATION",
  fullComputerName: "DESKTOP-WORKSTATION.local",
  workgroup: "WORKGROUP",
  penAndTouch: "No Pen or Touch Input available",
  productId: "00330-80000-00000-AA938",
  deviceId: "8D45F2C1-B9E7-4A3D-9F1E-C6B4A7E8D2F9",
  bios: "BIOS Version 2.19.1271 (C)2015 American Megatrends, Inc.",
  biosVersion: "2.19.1271",
  buildDate: "10/15/2023",
};

export const desktopApps = [
  ["This PC", "This PC", "thispc"],
  ["Home", "Portfolio", "files"],
  ["Pahae AI", "Pahae AI", "ai"],
  ["CV", "CV.pdf", "pdf"],
  ["Terminal", "Terminal", "terminal"],
  ["Bin", "Recycle Bin", "bin"],
  ["VS Code", "VS Code", "vscode"],
].map(([id, name, icon]) => ({
  id,
  name,
  title: name,
  icon: "/app_icons/" + icon + (icon === "pdf" ? ".svg" : ".png"),
}));
export const desktopFolders = [];
export const apps = [
  { id: "VS Code", name: "VS Code", icon: "/app_icons/vscode.png" },
  { id: "Pahae AI", name: "Pahae AI", icon: "/app_icons/ai.png" },
  { id: "Terminal", name: "Terminal", icon: "/app_icons/terminal.png" },
  { id: "Chrome", name: "Chrome", icon: "/app_icons/chrome.png" },
  { id: "Paint", name: "Paint", icon: "/app_icons/paint.png" },
  { id: "Folder", name: "Files", icon: "/app_icons/files.png" },
  { id: "Bin", name: "Bin", icon: "/app_icons/bin.png" },
  { id: "This PC", name: "This PC", icon: "/app_icons/thispc.png" },
];

export const games = [
  {
    id: "Infinite Zoom",
    name: "Infinite Zoom",
    icon: "/app_icons/infiniteZoom.png",
  },
  {
    id: "Little Alchemy",
    name: "Little Alchemy",
    icon: "/app_icons/littleAlchemy.png",
  },
  { id: "Pointer", name: "Pointer", icon: "/app_icons/pointer.png" },
  { id: "Universe", name: "Universe", icon: "/app_icons/universe.png" },
];
