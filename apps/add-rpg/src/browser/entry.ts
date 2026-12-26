// Both views consume the same ADD worker. The title menu and its background
// recording stay unloaded in the chapter with its own reactive soundscape.
if (new URLSearchParams(location.search).get("chapter") === "1") {
  // Name the entry point so a shared bundler helper cannot initialize
  // the classic title screen over the chapter.
  void import("./chapter/view").then(({ mountChapter }) => mountChapter())
} else {
  void import("./main")
  void import("./audio/boot")
}
