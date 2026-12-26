import ui from "@nuxt/ui/vue-plugin";
import { createApp } from "vue";
import App from "./App.vue";
import { decideStartup } from "./document/startup";
import { SAMPLE_SCREEN } from "./editor/sample";
import { settings } from "./editor/useSettings";
import { selectPlatform } from "./platform";
import { acquireAutosave, loadDraft } from "./platform/draftStore";
import "./style.css";

async function start() {
  const [platform, primary] = await Promise.all([selectPlatform(), acquireAutosave()]);
  const draft = primary ? await loadDraft().catch(() => null) : null;
  const startup = decideStartup({
    draft,
    startup: settings.value.startup,
    primary,
    sample: SAMPLE_SCREEN,
  });
  createApp(App, { platform, autosaves: primary, ...startup }).use(ui).mount("#app");
}

void start();
