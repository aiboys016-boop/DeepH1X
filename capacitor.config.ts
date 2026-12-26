import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.deeph1x.app",
  appName: "DeepH1X",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
  android: {
    backgroundColor: "#112726",
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
