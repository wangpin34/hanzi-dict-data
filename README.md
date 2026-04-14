# hanzi-dict-data

汉字字典数据处理工具集，基于 [Unicode Unihan](https://www.unicode.org/charts/unihan.html) 数据库，提取汉字的拼音、笔画、部首和释义，并通过 LLM 将英文释义翻译为中文。

## 环境要求

- [Bun](https://bun.sh/)（推荐运行时）
- Groq API Key（用于 LLM 翻译，配置在 `.env` 中）
- 本地运行 Ollama（可选备用）

## 安装

```bash
bun install
```

创建 `.env` 文件：

```
GROQ_API_KEY=your_api_key_here
```

## 脚本说明

### 1. `build.js` — 解析 Unihan 数据

解析 `Unihan_Readings.txt` 和 `Unihan_DictionaryLikeData.txt`，提取 CJK 汉字的拼音、英文释义、笔画数和部首信息。

```bash
bun build.js
```

输出：`unihan-base.json`

### 2. `to-kv.js` — 转换为 KV 格式

将 `unihan-base.json` 转换为扁平的键值对数组，供后续处理使用。

```bash
bun to-kv.js
```

输出：`kv-ready.json`

### 3. `convert-definitions.ts` — 翻译释义为中文

调用 Groq（主）或 Ollama（备用）将英文释义翻译为简洁的中文字典释义。

```bash
bun convert-definitions.ts
```

输入：`kv-ready.json` → 输出：`kv-final.jsonl`

### 4. `query.js` — 查询单个汉字

从 `kv-ready.json` 中查询指定汉字的信息。

```bash
bun query.js 大
```

## 处理流程

```
Unihan/*.txt → build.js → unihan-base.json → to-kv.js → kv-ready.json → convert-definitions.ts → kv-final.jsonl
```

## 许可证

MIT
