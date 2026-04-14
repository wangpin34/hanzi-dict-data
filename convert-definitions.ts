import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

// 👉 简单缓存（避免重复）
const cache = new Map<string, string>();

function sleep(ms: number): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

interface KVItem {
  key: string;
  value: string;
}

interface KVValue {
  definitions?: string;
  definitions_en?: string[];
}

interface GroqResponse {
  choices: { message: { content: string } }[];
}

interface OllamaResponse {
  response: string;
}

const INPUT = "kv-ready.json";
const OUTPUT = "kv-final.jsonl";
const data: KVItem[] = JSON.parse(fs.readFileSync(INPUT, "utf-8"));

// =========================
// Groq（主）
// =========================
async function callGroq(prompt: string): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "qwen2.5-72b-instruct",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2
    })
  });

  if (!res.ok) {
    throw new Error("Groq error: " + res.status);
  }

  const json: GroqResponse = await res.json();
  return json.choices[0].message.content;
}

async function callOllama(prompt: string): Promise<string> {
  const res = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    body: JSON.stringify({
      model: "qwen2.5",
      prompt,
      stream: false
    })
  });

  const json: OllamaResponse = await res.json();
  return json.response;
}

// 👉 核心 prompt（非常重要）
function buildPrompt(char: string, defs: string[]): string {
  return `
请将以下英文词义转换为简洁的中文字典释义（类似新华字典）：

要求：
- 每条释义简短（2~6字）
- 用中文
- 用分号分隔
- 不要解释
- 不要添加额外内容

汉字：${char}
英文释义：${defs.join(", ")}

输出格式：
分量大；再；层
`;
}

// =========================
// 清洗输出
// =========================
function cleanOutput(text: string): string[] {
  return text
    .trim()
    .replace(/\n/g, "")
    .replace(/。/g, "")
    .split(/[；;]/)
    .map(s => s.trim())
    .filter(Boolean);
}

function renderProgress(current: number, total: number, char: string, provider: string): void {
  const percent = ((current / total) * 100).toFixed(1);

  const barLength = 30;
  const filled = Math.round((current / total) * barLength);
  const bar = "█".repeat(filled) + "-".repeat(barLength - filled);

  const text = `[${bar}] ${current}/${total} (${percent}%) | ${char} | ${provider}`;

  process.stdout.write("\r" + text);
}

async function run(): Promise<void> {
  const itemPool: Array<KVItem> = [];
  const total = data.length;

  for (let i = 0; i < total; i++) {
    const item = data[i];
    itemPool.push(item);
    const char = item.key;
    const value: KVValue = JSON.parse(item.value);

    if (value.definitions) {
      renderProgress(i + 1, total, char, "cached");
      continue;
    }

    if (!value.definitions_en) {
      renderProgress(i + 1, total, char, "skip");
      continue;
    }

    const prompt = buildPrompt(char, value.definitions_en);

    let resultText: string;
    let provider = "";

    // 👉 优先 Groq
    try {
      resultText = await callGroq(prompt);
      provider = "Groq";
    } catch (err) {
      try {
        resultText = await callOllama(prompt);
        provider = "Ollama";
      } catch (err2) {
        provider = "FAIL";
        renderProgress(i + 1, total, char, provider);
        continue;
      }
    }

    const cleaned = cleanOutput(resultText);

    //
    value.definitions = cleaned.join('，');
    item.value = JSON.stringify(value);

    renderProgress(i + 1, total, char, provider);

    await sleep(500);

    // checkpoint
    if (itemPool.length >= 20) {
      fs.appendFileSync(
      OUTPUT,
      itemPool.map(item => JSON.stringify(item)).join("\n") + "\n"
      );
      itemPool.length = 0; // 清空缓存
    }
  }

  console.log(`\n🎉 Done → ${OUTPUT}`);
}

run();
