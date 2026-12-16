import { ease, skyCamera, type SkySource } from "./sky-camera";
import "./sky-landing.css";

const duration = 5.65;
const route = "/astronomy/";

// Created only while the Sky card is selected. Loading this document early
// lets the flight and the landing use the same decoded photograph and crop.
export function prepareSky(getSource: () => SkySource | null) {
  const shell = document.querySelector<HTMLElement>(".concept-orrery")!;
  const root = document.documentElement;
  const frame = document.createElement("iframe");
  frame.className = "sky-viewport";
  frame.title = "Sky · Astronomy";
  frame.inert = true;
  frame.style.opacity = "0";
  frame.style.pointerEvents = "none";
  const skip = document.createElement("button");
  skip.className = "sky-skip";
  skip.hidden = true;
  skip.type = "button";
  skip.textContent = "Skip flight →";
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  const keys = { ...opts, capture: true };
  const title = document.title;
  let page: Document, photo: HTMLImageElement, exit: HTMLAnchorElement;
  // Three checks instanceof HTMLImageElement to allocate the GPU texture at
  // intrinsic size. An iframe image fails that check and gives its CSS size.
  const textureImage = new Image();
  let labels: HTMLElement[] = [];
  let camera: ReturnType<typeof skyCamera> | undefined;
  let video: HTMLVideoElement | undefined;
  let position = 0,
    target = 0,
    last = 0,
    animation = 0,
    timeout = 0;
  let active = false,
    moving = false,
    loaded = false,
    quiet = false;
  const reduced = () =>
    quiet || matchMedia("(prefers-reduced-motion: reduce)").matches;

  function show(t: number) {
    position = t;
    root.style.setProperty("--sky-chrome", String(1 - ease(0, 0.46, t)));
    frame.style.opacity = String(ease(4.12, 4.73, t));
    labels.forEach((el, i) => {
      const start = [4.88, 4.55, 4.89, 4.76, 5.1][i];
      const progress = ease(start, start + 0.55, t);
      el.style.opacity = String(progress);
      if (i !== 2)
        el.style.translate = "0 " + (1 - progress) * (i === 0 ? -7 : 9) + "px";
    });
    if (t < 4.8) camera?.draw(t);
  }
  function stopVideo() {
    if (!video) return;
    video.pause();
    video.remove();
    video = undefined;
  }
  function reset() {
    cancelAnimationFrame(animation);
    clearTimeout(timeout);
    stopVideo();
    camera?.release();
    camera = undefined;
    skip.hidden = true;
    frame.inert = true;
    frame.style.opacity = "0";
    frame.style.pointerEvents = "none";
    if (active) {
      shell.inert = false;
      root.removeAttribute("data-sky-flight");
      root.style.removeProperty("--sky-chrome");
      document.title = title;
    }
    active = moving = false;
    position = target = 0;
  }
  function settle() {
    if (!moving) return;
    cancelAnimationFrame(animation);
    clearTimeout(timeout);
    stopVideo();
    if (!target) {
      reset();
      shell
        .querySelector<HTMLAnchorElement>(".orrery-world-detail a")
        ?.focus({ preventScroll: true });
      return;
    }
    if (!loaded) {
      location.replace(route);
      return;
    }
    moving = false;
    show(duration);
    labels.forEach((el) => {
      el.style.opacity = "";
      el.style.translate = "";
    });
    skip.hidden = true;
    frame.inert = false;
    frame.style.pointerEvents = "auto";
    document.title = "Astronomy · Josh Pila";
    exit.focus({ preventScroll: true });
  }
  function step(stamp: number) {
    if (!moving || document.hidden) return;
    const elapsed = last ? Math.max(0, (stamp - last) / 1000) : 0;
    last = stamp;
    const next = Math.max(
      0,
      Math.min(duration, position + (target ? elapsed : -elapsed)),
    );
    if (next === target) {
      settle();
      return;
    }
    try {
      show(next);
    } catch {
      settle();
      return;
    }
    animation = requestAnimationFrame(step);
  }
  function recordFallback() {
    video = document.createElement("video");
    video.className = "sky-recording";
    video.muted = true;
    video.playsInline = true;
    video.src = "/astronomy/sky/descent.mp4";
    video.onended = video.onerror = settle;
    const guard = () => {
      clearTimeout(timeout);
      timeout = window.setTimeout(settle, 3500);
    };
    video.ontimeupdate = guard;
    document.body.insertBefore(video, frame);
    guard();
    video.play().catch(settle);
  }
  function travel() {
    cancelAnimationFrame(animation);
    last = 0;
    if (reduced() || (!target && !camera)) {
      settle();
      return;
    }
    if (!camera) {
      const source = getSource();
      if (!source || source.renderer.getContext().isContextLost()) {
        recordFallback();
        return;
      }
      try {
        camera = skyCamera(source, photo, textureImage);
      } catch {
        source.freeze(false);
        recordFallback();
        return;
      }
    }
    camera.measure();
    animation = requestAnimationFrame(step);
  }
  function enter() {
    if (active) return;
    active = moving = true;
    target = duration;
    shell.inert = true;
    root.setAttribute("data-sky-flight", "");
    skip.hidden = false;
    skip.focus({ preventScroll: true });
    if (loaded) travel();
    else timeout = window.setTimeout(settle, 4500);
  }
  function depart() {
    if (!active || !target) return;
    clearTimeout(timeout);
    target = 0;
    moving = true;
    if (page?.querySelector("main.open"))
      page.querySelector<HTMLButtonElement>(".close")?.click();
    frame.inert = true;
    frame.style.pointerEvents = "none";
    skip.hidden = false;
    skip.focus({ preventScroll: true });
    travel();
  }
  function back() {
    if (history.state?.skyFlight) history.back();
    else {
      history.replaceState(null, "", "/?selected=sky");
      depart();
    }
  }
  function onKey(e: KeyboardEvent) {
    if (!active) return;
    if (moving && (e.key === "Escape" || e.key === " ")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      settle();
    } else if (
      !moving &&
      e.key === "Escape" &&
      !page.querySelector("main.open")
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      back();
    }
  }
  frame.addEventListener(
    "load",
    async () => {
      const doc = frame.contentDocument;
      const image = doc?.querySelector<HTMLImageElement>(".picture img");
      const link = doc?.querySelector<HTMLAnchorElement>("a.return");
      if (!doc || !image || !link) return;
      page = doc;
      photo = image;
      exit = link;
      labels = Array.from(
        doc.querySelectorAll(".return,.heading,.lunar,.routes,.inscription"),
      );
      doc.addEventListener("keydown", onKey, keys);
      exit.addEventListener(
        "click",
        (e) => {
          if (e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey)
            return;
          e.preventDefault();
          back();
        },
        opts,
      );
      textureImage.src = image.currentSrc || image.src;
      await Promise.all([
        image.decode().catch(() => {}),
        textureImage.decode().catch(() => {}),
        doc.fonts.ready,
      ]);
      if (controller.signal.aborted) return;
      loaded = true;
      if (active && moving && target) {
        clearTimeout(timeout);
        travel();
      }
    },
    opts,
  );
  frame.src = "/astronomy/sky/";
  document.body.append(frame, skip);
  skip.addEventListener("click", settle, opts);
  window.addEventListener("keydown", onKey, keys);
  window.addEventListener(
    "resize",
    () => {
      camera?.measure();
    },
    opts,
  );
  window.addEventListener(
    "popstate",
    () => {
      if (location.pathname === route && history.state?.skyFlight) enter();
      else depart();
    },
    opts,
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      last = 0;
      if (!moving || !camera) return;
      cancelAnimationFrame(animation);
      if (!document.hidden) animation = requestAnimationFrame(step);
    },
    opts,
  );
  return {
    open(reduce: boolean) {
      if (active) return;
      quiet = reduce;
      history.pushState({ skyFlight: true }, "", route);
      enter();
    },
    dispose() {
      controller.abort();
      reset();
      frame.remove();
      skip.remove();
    },
  };
}
