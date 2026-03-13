const fs = require("fs");
const path = require("path");

const tsconfigPath = path.join(
  __dirname,
  "../node_modules/expo-modules-core/tsconfig.json"
);

try {
  const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, "utf8"));

  // Fix the extends path
  if (tsconfig.extends === "expo-module-scripts/tsconfig.base") {
    tsconfig.extends = "../expo-module-scripts/tsconfig.base";
  }

  // Add declaration option
  if (!tsconfig.compilerOptions.declaration) {
    tsconfig.compilerOptions.declaration = true;
  }

  fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfig, null, 2) + "\n");
  console.log("✓ Fixed expo-modules-core/tsconfig.json");
} catch (error) {
  console.error("Error patching tsconfig:", error.message);
}
