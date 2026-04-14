import fs from "fs";
import path from "path";

const DIR = "./Unihan";

// 👉 只处理这两个文件就够了
const FILES = [
  "Unihan_Readings.txt",
  "Unihan_DictionaryLikeData.txt"
];

const dict = {};

function codeToChar(code) {
  return String.fromCodePoint(parseInt(code.replace("U+", ""), 16));
}

function ensure(char) {
  if (!dict[char]) {
    dict[char] = { char };
  }
  return dict[char];
}

function isCJK(char) {
  return /[\u4e00-\u9fff]/.test(char);
}

function parseLine(line) {
  if (!line || line.startsWith("#")) return null;
  const parts = line.split("\t");
  if (parts.length < 3) return null;
  return parts;
}

// 👉 主解析逻辑
for (const file of FILES) {
  const filePath = path.join(DIR, file);
  const content = fs.readFileSync(filePath, "utf-8");

  const lines = content.split("\n");

  for (const line of lines) {
    const parsed = parseLine(line);
    if (!parsed) continue;

    const [code, field, value] = parsed;
    const char = codeToChar(code);

    if (!isCJK(char)) continue;

    const entry = ensure(char);

    switch (field) {
      case "kMandarin":
        entry.pinyin = value.split(" ");
        break;

      case "kDefinition":
        entry.definitions_en = value.split(", ");
        break;

      case "kTotalStrokes":
        entry.strokes = Number(value);
        break;

      case "kRSUnicode":
        entry.radical = Number(value.split(".")[0]);
        break;
    }
  }
}

console.log("Parsed chars:", Object.keys(dict).length);

// 👉 过滤：必须有拼音 or 释义
const filtered = Object.fromEntries(
  Object.entries(dict).filter(([_, v]) => {
    return v.pinyin || v.definitions_en;
  })
);

// 👉 可选：限制数量（方便调试）
// const limited = Object.fromEntries(Object.entries(filtered).slice(0, 2000));

fs.writeFileSync(
  "unihan-base.json",
  JSON.stringify(filtered, null, 2)
);

console.log("Done → unihan-base.json");