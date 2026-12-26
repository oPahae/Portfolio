import { useEffect, useState, useRef } from "react";
import { X, Trash2 } from "lucide-react";
const policy =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:; base-uri 'none'; form-action 'none'\">";
const bridge = `
function send(kind,...args){
 parent.postMessage({kind,text:args.map(value=>{try{return typeof value==="string"?value:JSON.stringify(value)??String(value)}catch{return String(value)}}).join(" ").slice(0,5000)},"*")
}
for(const k of ["error","warn","log","info","debug"])console[k]=(...args)=>send(k,...args)
window.onerror=(m,u,l)=>send("error",m,"at line",l)
window.onunhandledrejection=e=>send("error",String(e.reason))
`;
function documentFor(job) {
  if (job.js) {
    const prologue = bridge
      .replace("parent.postMessage", "self.postMessage")
      .replace('},"*")', "})")
      .replaceAll("window.", "self.");
    const code = JSON.stringify(prologue + "\n" + job.code).replaceAll(
      "<",
      "\\u003c",
    );
    return (
      policy +
      "<script>" +
      bridge +
      `
 const worker=new Worker(URL.createObjectURL(new Blob([${code}],{type:"text/javascript"})))
 worker.onmessage=e=>parent.postMessage(e.data,"*")
 worker.onerror=e=>send("error",e.message)
 setTimeout(()=>{worker.terminate();send('status','Process stopped after 5 seconds.')},5000)
 </script>`
    );
  }
  const doc = new DOMParser().parseFromString(job.code, "text/html");
  const local = (path) => job.assets[path.replace(/^\.\//, "")];
  for (const node of doc.querySelectorAll("link[rel=stylesheet]")) {
    const css = local(node.getAttribute("href") || "");
    if (typeof css === "string") {
      const style = doc.createElement("style");
      style.textContent = css;
      node.replaceWith(style);
    }
  }
  for (const node of doc.querySelectorAll("script[src]")) {
    const js = local(node.getAttribute("src"));
    if (typeof js === "string") {
      node.removeAttribute("src");
      node.textContent = js;
    }
  }
  return (
    "<!doctype html>" +
    policy +
    "<script>" +
    bridge +
    "</script>" +
    doc.documentElement.outerHTML
  );
}
export default function Preview({ job, close }) {
  const frame = useRef(null);
  const [lines, output] = useState([]);
  const [html] = useState(() => documentFor(job));
  useEffect(() => {
    let count = 0;
    function receive(e) {
      if (
        e.source !== frame.current?.contentWindow ||
        typeof e.data?.text !== "string" ||
        ++count > 250
      )
        return;
      output((old) => [
        ...old,
        { kind: String(e.data.kind), text: e.data.text.slice(0, 5000) },
      ]);
    }
    window.addEventListener("message", receive);
    frame.current.srcdoc = html;
    return () => window.removeEventListener("message", receive);
  }, [html]);
  return (
    <div className={"runner " + (job.js ? "jsRun" : "")}>
      <div className="runHeader">
        {job.js ? "OUTPUT" : "PREVIEW"} · {job.name}
        <button title="Clear output" onClick={() => output([])}>
          <Trash2 />
        </button>
        <button title="Stop and close" onClick={close}>
          <X />
        </button>
      </div>
      <iframe
        ref={frame}
        sandbox="allow-scripts"
        title="Code preview"
        referrerPolicy="no-referrer"
      />
      {(job.js || lines.length > 0) && (
        <div className="runLog" role="log">
          {!lines.length && "Running…"}
          {lines.map((l, i) => (
            <pre className={l.kind === "error" ? "runError" : ""} key={i}>
              {l.text}
            </pre>
          ))}
        </div>
      )}
    </div>
  );
}
