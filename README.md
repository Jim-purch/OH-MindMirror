# MindMirror (心镜) · OH-Card AI Explorer

> **这不是占卜，这是一面映照内心的镜子。**  
> 一款基于经典 **OH 潜意识图像卡** 与 **多模态 AI 心理引导师** 的开源自我探索应用。

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

---

## ✨ 核心特性

- **🎴 完整数字 OH 卡牌库**：内置 89 张图像卡 + 88 张文字卡（共 7,832 种随机组合），配有 3D 翻牌洗牌交互体验，并经过轻量化压缩优化（总静态资源 < 10 MB），在线打开即秒加载。
- **👁️ 多模态视觉读图引导（Gemini）**：使用 Google Gemini 时，自动将抽到的 OH 图像卡转为 Base64 `inlineData` 附带给模型，让 AI 引导师真正「看见」牌面细节，结合内置《OH 卡提问参考手册》以非评判、开放式、不替代解读的方式引导自我觉察（自动优雅降级至纯文本）。
- **🔐 隐私优先 · BYOK（自带密钥）**：纯前端架构，无需注册登录。支持 **Google Gemini**、**OpenAI** 及任意 **OpenAI 兼容接口**（如 DeepSeek、Qwen、硅基流动等），API Key 与咨询历史记录**仅保存在本地浏览器 `localStorage`**，直连模型服务商，不经过任何中间服务器。
- **🖼️ 一键导出心语卡片（PNG） & 对话记录（TXT）**：使用纯 HTML5 Canvas 渲染高颜值分享图（含抽到的图像卡、文字卡标题、此刻心语摘录与日期），也可一键导出完整 `.txt` 文本记录。
- **🌿 零门槛体验模式**：无需先填 API Key 即可直接抽卡、翻牌、阅读开场觉察引导并导出心语卡片，随时在设置中填入密钥即可无缝开启 AI 深度对话。

---

## 🚀 快速开始（本地开发）

### 环境要求

- Node.js 18+

### 安装与运行

```bash
# 1. 克隆仓库
git clone https://github.com/Jim-purch/OH-MindMirror.git
cd OH-MindMirror

# 2. 安装依赖
npm install

# 3. （可选）配置本地默认 Gemini API Key，也可直接在页面设置中填写
cp .env.example .env.local

# 4. 启动开发服务器（默认端口 3000）
npm run dev
```

打开浏览器访问 `http://localhost:3000` 即可开始探索。

### 构建生产版本

```bash
npm run build
npm run preview
```

---

## ☁️ 一键部署到 Vercel

本项目为纯静态前端 Vite 应用，零后端依赖，可直接部署到 Vercel / Cloudflare Pages / Netlify：

1. Fork 或导入本仓库到 [Vercel](https://vercel.com/new)。
2. 保持默认配置即可：
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. 无需配置环境变量即可部署（访问者在前端界面自带 API Key 即可使用）；如希望部署带默认 Gemini Key 的私有实例，可按需设置 `GEMINI_API_KEY`。

---

## 📁 项目结构

```text
OH-MindMirror/
├── public/cards/          # 压缩优化后的 OH 图像卡 (0-88) 与文字卡 (89-177)
├── components/
│   ├── CardDrawer.tsx     # 3D 洗牌与翻牌抽卡交互
│   ├── ChatArea.tsx       # 探索对话区、卡牌预览、心语卡片 PNG/TXT 导出
│   ├── HistorySidebar.tsx # 本地咨询历史记录管理
│   └── SettingsModal.tsx  # BYOK 多模型提供商配置弹窗
├── services/
│   └── geminiService.ts   # Gemini 多模态读图 & OpenAI 兼容接口统一适配层
├── utils/
│   └── exportInsightCard.ts # 纯 Canvas 心语卡片 PNG 渲染导出
├── constants.ts           # OH 卡索引映射与专业心理引导 System Prompt
├── App.tsx                # 主应用状态与会话持久化
└── index.css              # Tailwind CSS v4 样式与 3D 翻牌动画
```

---

## ⚠️ 伦理与使用边界说明

OH 卡是一种促进潜意识联想、情绪觉察与创意表达的自我探索工具，**并非占卜，也不能替代专业心理咨询或临床医疗诊断**。如果你正处于严重的情绪困扰或心理危机中，请及时寻求专业心理咨询师或医疗机构的帮助。

---

## 📄 License

本项目采用 [MIT License](./LICENSE) 开源。
