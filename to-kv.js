import fs from "fs";

const dict = JSON.parse(fs.readFileSync("unihan-base.json", "utf-8"));

const kv = Object.entries(dict).map(([key, value]) => ({
  key,
  value: JSON.stringify(value),
}));

fs.writeFileSync("kv-ready.json", JSON.stringify(kv));

console.log("Done → kv-ready.json");