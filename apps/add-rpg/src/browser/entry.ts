// The game always boots into the same world, regardless of its story state.
// Only an explicit compatibility request loads the Classic title and music.
if (new URLSearchParams(location.search).get("classic") === "1") {
  void import("./main")
  void import("./audio/boot")
} else {
  void import("./campaign/view").then(({ mountCampaign }) => mountCampaign())
}
