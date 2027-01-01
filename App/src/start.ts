import ui from "@nuxt/ui/vue-plugin";
import { createApp } from "vue";
import App from "./App.vue";
import { decideStartup } from "./document/startup";
import { settings } from "./editor/useSettings";
import { selectPlatform } from "./platform";
import { acquireAutosave, loadSession } from "./platform/draftStore";

export async function start() {
  const [platform, primary] = await Promise.all([selectPlatform(), acquireAutosave()]);
  const stored = primary ? await loadSession().catch(() => null) : null;
  const startup = decideStartup({
    stored,
    startup: settings.value.startup,
    primary,
  });
  createApp(App, { platform, autosaves: primary, ...startup }).use(ui).mount("#app");
}
