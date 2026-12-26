// Both views consume the same ADD worker. The title menu and its background
// recording stay unloaded in the chapter with its own reactive soundscape.
if (new URLSearchParams(location.search).get("chapter") === "1") {
  void import("./chapter/view")
} else {
  void import("./main")
  void import("./audio/boot")
}
