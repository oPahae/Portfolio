import { memo, useEffect, useRef } from "react";
function Wallpaper({ plain }) {
  const crest = useRef(null);
  useEffect(() => {
    const node = crest.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      x = 0,
      y = 0;
    function update() {
      frame = 0;
      node.style.transform =
        "rotateX(" +
        -y * 15 +
        "deg) rotateY(" +
        x * 23 +
        "deg) translateZ(12px)";
      node.style.setProperty("--shine", 50 + 45 * x + "%");
    }
    function aim(a, b) {
      x = a;
      y = b;
      if (!frame) frame = requestAnimationFrame(update);
    }
    function move(e) {
      if (e.pointerType !== "touch" && !reduce.matches)
        aim(
          (e.clientX * 2) / innerWidth - 1,
          (e.clientY * 2) / innerHeight - 1,
        );
    }
    function rest() {
      aim(0, 0);
    }
    if (!plain) window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", rest);
    window.addEventListener("blur", rest);
    reduce.addEventListener("change", rest);
    rest();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", rest);
      document.documentElement.removeEventListener("pointerleave", rest);
      reduce.removeEventListener("change", rest);
    };
  }, [plain]);
  return (
    <div aria-hidden="true" className="wallpaper">
      <div className="wings" ref={crest}>
        {!plain &&
          Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              style={{ transform: "translateZ(" + (-2 * i - 2) + "px)" }}
            />
          ))}
        <img src="/wings.png" alt="" />
        <b />
      </div>
    </div>
  );
}
export default memo(Wallpaper);
