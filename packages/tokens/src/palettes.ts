export type Palette = readonly [string, string, string, string, string, string, string, string, string, string];

export const palettes = {
  aqua: ["#edf6ff", "#d0e4ff", "#a0c8ff", "#76b2ff", "#4499ff", "#1583f5", "#0063c9", "#0053ad", "#073f84", "#082f63"],
  rose: ["#fff0f3", "#fbdde6", "#fab5c9", "#f393ae", "#ee7896", "#e2577c", "#a3264b", "#861c3d", "#681634", "#50132b"],
  coral: ["#fff2ed", "#ffded3", "#ffbda8", "#ff9c82", "#ff8265", "#f16044", "#b5321b", "#932916", "#752215", "#521c16"],
  clay: ["#fff4ee", "#f9dfce", "#efc2a4", "#e9aa82", "#db9167", "#ca794a", "#9c4820", "#813816", "#642e18", "#462318"],
  amber: ["#fff7df", "#ffedb1", "#ffda79", "#fac34a", "#edac28", "#da9214", "#905700", "#754501", "#593509", "#392711"],
  olive: ["#f7f8e6", "#eaefbf", "#d7df90", "#c0cd68", "#abb943", "#93a12d", "#646e11", "#505b09", "#3d460b", "#2a320c"],
  sage: ["#f0f7ed", "#dbead6", "#b8d9b4", "#99c698", "#7db27b", "#62a061", "#416d40", "#305930", "#284529", "#1d3521"],
  jade: ["#e9fbf1", "#c7f2dc", "#91e5bd", "#63d5a4", "#37c58b", "#1aab72", "#00744c", "#005e40", "#074833", "#073626"],
  lagoon: [
    "#e6fbfb",
    "#bff2f2",
    "#86e3e5",
    "#58d0d7",
    "#31bfc9",
    "#14a5b3",
    "#006f7c",
    "#005966",
    "#074753",
    "#063540",
  ],
  indigo: [
    "#f1f2ff",
    "#e0e3ff",
    "#c1c8ff",
    "#a1adff",
    "#8394ff",
    "#697dfa",
    "#3f50bc",
    "#33419f",
    "#28337e",
    "#232952",
  ],
  iris: ["#f6f2ff", "#eaddff", "#d4bfff", "#bd9cff", "#ae84ff", "#996aea", "#7040b9", "#593098", "#46247b", "#331d55"],
  plum: ["#fff1fb", "#f6ddf3", "#efb8e6", "#df98d7", "#d37bc7", "#c85eb8", "#933487", "#77286d", "#5c2253", "#411c3c"],
} as const satisfies Record<string, Palette>;

export type Accent = keyof typeof palettes;
for (const ramp of Object.values(palettes)) Object.freeze(ramp);
Object.freeze(palettes);
export const accents = Object.freeze(Object.keys(palettes) as Accent[]);
export const defaultAccent: Accent = "aqua";
