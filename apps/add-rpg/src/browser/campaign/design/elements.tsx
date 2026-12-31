import type { JSX } from "solid-js"

// All campaign primitives live here. Solid forwards refs and event types to the original element.
type Props<K extends keyof JSX.IntrinsicElements> = JSX.IntrinsicElements[K]
export const Game = (p: Props<"main">) => <main {...p} />
export const Sheet = (p: Props<"aside">) => <aside {...p} />
export const Section = (p: Props<"section">) => <section {...p} />
export const Article = (p: Props<"article">) => <article {...p} />
export const Header = (p: Props<"header">) => <header {...p} />
export const Footer = (p: Props<"footer">) => <footer {...p} />
export const Navigation = (p: Props<"nav">) => <nav {...p} />
export const Button = (p: Props<"button">) => <button type="button" {...p} />
export const Link = (p: Props<"a">) => <a {...p} />
export const Select = (p: Props<"select">) => <select {...p} />
export const Option = (p: Props<"option">) => <option {...p} />
export const ChoiceField = (p: Omit<Props<"label">, "class">) => <label class="choice-field" {...p} />
export const Label = (p: Props<"label">) => <label {...p} />
export const Input = (p: Props<"input">) => <input {...p} />
export const Output = (p: Props<"output">) => <output {...p} />
export const Progress = (p: Props<"progress">) => <progress {...p} />
export const Dialog = (p: Props<"dialog">) => <dialog {...p} />
export const Disclosure = (p: Props<"details">) => <details {...p} />
export const Summary = (p: Props<"summary">) => <summary {...p} />
export const List = (p: Props<"ol">) => <ol {...p} />
export const Item = (p: Props<"li">) => <li {...p} />
export const Ledger = (p: Props<"dl">) => <dl {...p} />
export const Term = (p: Props<"dt">) => <dt {...p} />
export const Value = (p: Props<"dd">) => <dd {...p} />
export const Title = (p: Props<"h1">) => <h1 {...p} />
export const Heading = (p: Props<"h2">) => <h2 {...p} />
export const Subheading = (p: Props<"h3">) => <h3 {...p} />
export const MinorHeading = (p: Props<"h4">) => <h4 {...p} />
export const Paragraph = (p: Props<"p">) => <p {...p} />
export const Hint = (p: Props<"small">) => <small {...p} />
export const Code = (p: Props<"pre">) => <pre {...p} />
export const Bold = (p: Props<"b">) => <b {...p} />
export const Strong = (p: Props<"strong">) => <strong {...p} />
export const Emphasis = (p: Props<"em">) => <em {...p} />
export const Break = (p: Props<"br">) => <br {...p} />
export const Accent = (p: Props<"i">) => <i {...p} />
export const Inline = (p: Props<"span">) => <span {...p} />
export const Group = (p: Props<"div">) => <div {...p} />
export const Image = (p: Props<"img">) => <img {...p} />
export const Canvas = (p: Props<"canvas">) => <canvas {...p} />

// Primary choices, secondary actions and the recurring parts of a journal page.
export const Action = (p: Omit<Props<"button">, "class">) => <button type="button" class="action" {...p} />
export const BeatBar = (p: Omit<Props<"div">, "class">) => <div class="rhythm" {...p} />
export const Choices = (p: Omit<Props<"div">, "class">) => <div class="choices" {...p} />
export const IconButton = (p: Omit<Props<"button">, "class">) => (
  <button type="button" class="shutter" {...p} />
)
export const Note = (p: Omit<Props<"p">, "class">) => <p class="note" {...p} />
export const PageHeading = (p: Omit<Props<"div">, "class">) => <div class="lip" {...p} />
export const PlaceLink = (p: Omit<Props<"button">, "class">) => (
  <button type="button" class="local-link" {...p} />
)
export const Primary = (p: Omit<Props<"button">, "class">) => (
  <button type="button" class="action gold" {...p} />
)
export const Risk = (p: Omit<Props<"button">, "class">) => (
  <button type="button" class="action risky" {...p} />
)
export const Story = (p: Omit<Props<"p">, "class">) => <p class="prose" {...p} />
export const TextButton = (p: Omit<Props<"button">, "class">) => <button type="button" class="plain" {...p} />
export const WalkPanel = (p: Omit<Props<"div">, "class">) => <div class="foot-panel" {...p} />

// Shared drawing primitives. SVG geometry and painted colours belong to the artwork.
export const Drawing = (p: Props<"svg">) => <svg {...p} />
export const Definitions = (p: Props<"defs">) => <defs {...p} />
export const Layer = (p: Props<"g">) => <g {...p} />
export const Stamp = (p: Props<"use">) => <use {...p} />
export const Circle = (p: Props<"circle">) => <circle {...p} />
export const Rect = (p: Props<"rect">) => <rect {...p} />
export const Line = (p: Props<"line">) => <line {...p} />
export const Polyline = (p: Props<"polyline">) => <polyline {...p} />
export const Picture = (p: Props<"image">) => <image {...p} />
export const Ellipse = (p: Props<"ellipse">) => <ellipse {...p} />
export const Lettering = (p: Props<"text">) => <text {...p} />
export const Path = (p: Props<"path">) => <path {...p} />
export const Description = (p: Props<"title">) => <title {...p} />
export const Pattern = (p: Props<"pattern">) => <pattern {...p} />
export const Clip = (p: Props<"clipPath">) => <clipPath {...p} />
export const Stop = (p: Props<"stop">) => <stop {...p} />
export const Gradient = (p: Props<"linearGradient">) => <linearGradient {...p} />
