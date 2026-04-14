import fs from "fs";

// 👉 只在启动时加载一次（避免重复 IO）
const raw = fs.readFileSync("kv-ready.json", "utf-8");
const kvArray = JSON.parse(raw);

// 👉 转成 Map，查询 O(1)
const dict = new Map();

for (const item of kvArray) {
  dict.set(item.key, JSON.parse(item.value));
}

// 👉 获取输入字符
const input = process.argv[2];

if (!input) {
  console.log("Usage: node query.js <汉字>");
  process.exit(1);
}

const result = dict.get(input);

if (!result) {
  console.log(JSON.stringify({ [input]: null }, null, 2));
} else {
  console.log(JSON.stringify({ [input]: result }, null, 2));
}