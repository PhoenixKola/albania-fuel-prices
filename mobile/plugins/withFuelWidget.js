const fs = require("node:fs");
const path = require("node:path");
const { withAndroidManifest, withDangerousMod, withMainApplication } = require("expo/config-plugins");

const receiverName = "com.phoenixkola.karburantisot.fuelwidget.FuelWidgetProvider";
const packageLine = "packages.add(com.phoenixkola.karburantisot.fuelwidget.FuelWidgetPackage());";
const kotlinLine = "add(com.phoenixkola.karburantisot.fuelwidget.FuelWidgetPackage())";

module.exports = function withFuelWidget(config) {
  const enabled = process.env.KS_ANDROID_FUEL_WIDGET === "true";
  config = withAndroidManifest(config, config => {
    const app = config.modResults.manifest.application[0];
    const existing = app.receiver ?? [];
    const others = existing.filter(receiver => receiver.$["android:name"] !== receiverName);
    if (enabled) others.push({
      $: { "android:name": receiverName, "android:exported": "false", "android:label": "Karburanti Sot" },
      "intent-filter": [{ action: [{ $: { "android:name": "android.appwidget.action.APPWIDGET_UPDATE" } }] }],
      "meta-data": [{ $: { "android:name": "android.appwidget.provider", "android:resource": "@xml/fuel_widget_info" } }],
    });
    if (others.length) app.receiver = others;
    else delete app.receiver;
    return config;
  });
  config = withMainApplication(config, config => {
    let source = config.modResults.contents.replaceAll(packageLine, "").replaceAll(kotlinLine, "");
    if (enabled) {
      if (config.modResults.language === "kt" && source.includes("PackageList(this).packages.apply {")) {
        source = source.replace("PackageList(this).packages.apply {", `PackageList(this).packages.apply {\n              ${kotlinLine}`);
      } else if (config.modResults.language === "java" && source.includes("return packages;")) {
        source = source.replace("return packages;", `${packageLine}\n        return packages;`);
      } else throw new Error("Fuel widget could not register its React package");
    }
    config.modResults.contents = source;
    return config;
  });
  return withDangerousMod(config, ["android", async config => {
    if (!enabled) return config;
    const base = path.join(config.modRequest.platformProjectRoot, "app", "src", "main");
    for (const [file, folder] of [
      ["FuelWidgetProvider.java", "java/com/phoenixkola/karburantisot/fuelwidget"],
      ["FuelWidgetPackage.java", "java/com/phoenixkola/karburantisot/fuelwidget"],
      ["fuel_widget.xml", "res/layout"], ["fuel_widget_info.xml", "res/xml"],
      ["fuel_widget_background.xml", "res/drawable"],
    ]) {
      const dir = path.join(base, folder);
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(path.join(__dirname, "fuel-widget", file), path.join(dir, file));
    }
    for (const [folder, text, surface] of [["values", "#102033", "#FFFCF6"], ["values-night", "#EEF9F4", "#102724"]]) {
      const dir = path.join(base, "res", folder);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "fuel_widget_colors.xml"),
        `<resources><color name="fuel_widget_text">${text}</color><color name="fuel_widget_surface">${surface}</color></resources>\n`);
    }
    return config;
  }]);
};
