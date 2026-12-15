'use client';

import { jsx, jsxs } from "react/jsx-runtime";
import { ShowcaseNav } from "./components/ShowcaseNav";
import { CursorTrail } from "./components/CursorTrail";
import { PointerLayer } from "./components/PointerLayer";
import { TourHud } from "./components/TourHud";
import { Hero } from "./sections/Hero";
import { Everything } from "./sections/Everything";
import { Academic } from "./sections/Academic";
import { Community } from "./sections/Community";
import { Marketplace } from "./sections/Marketplace";
import { Utilities } from "./sections/Utilities";
import { Closing } from "./sections/Closing";
import { useRevealScope } from "./motion/reveal";
export default function PlatformPage() {
  useRevealScope("[data-platform]");
  return /* @__PURE__ */ jsxs("div", { "data-platform": true, className: "bg-ivory text-ink", children: [
    /* @__PURE__ */ jsx(ShowcaseNav, {}),
    /* @__PURE__ */ jsx(PointerLayer, {}),
    /* @__PURE__ */ jsx(CursorTrail, {}),
    /* @__PURE__ */ jsx(TourHud, {}),
    /* @__PURE__ */ jsxs("main", { id: "main", children: [
      /* @__PURE__ */ jsx(Hero, {}),
      /* @__PURE__ */ jsx(Everything, {}),
      /* @__PURE__ */ jsx(Academic, {}),
      /* @__PURE__ */ jsx(Community, {}),
      /* @__PURE__ */ jsx(Marketplace, {}),
      /* @__PURE__ */ jsx(Utilities, {}),
      /* @__PURE__ */ jsx(Closing, {})
    ] })
  ] });
}
