import { Monitor, Folder, Image, Music, Film, FileText } from "lucide-react";
import { systemInfo } from "@/utils/apps";
export default function ThisPC({ setPage }) {
  return (
    <div className="p-6">
      <div className="flex gap-4 items-center mb-6">
        <Monitor className="text-blue-500 !w-10 !h-10" />
        <div>
          <h2 className="text-xl font-semibold">{systemInfo.edition}</h2>
          <p className="opacity-75">
            Portfolio desktop · {systemInfo.computerName}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(155px,1fr))] gap-3">
        {[
          ["Files", Folder, "Folder"],
          ["Documents", FileText, "Docs"],
          ["My Videos", Film],
          ["My Images", Image],
          ["My Audios", Music],
        ].map(([label, Icon, id]) => (
          <button
            key={label}
            className="flex gap-3 items-center border border-line dark:border-line-dark rounded-lg p-4"
            onClick={() => setPage(id || label)}
          >
            <Icon className="text-blue-500" />
            {label}
          </button>
        ))}
      </div>
      <h3 className="font-semibold text-base mt-8 mb-3">
        Simulated device specifications
      </h3>
      <dl>
        {Object.entries({
          Processor: systemInfo.processor,
          Memory: systemInfo.installedRam,
          System: systemInfo.systemType,
          Version: systemInfo.version,
          Build: systemInfo.build,
        }).map(([k, v]) => (
          <div
            key={k}
            className="flex gap-5 py-3 border-t border-line dark:border-line-dark"
          >
            <dt className="w-24 shrink-0 opacity-75">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
