import { GoogleGenAI, Chat, Part } from "@google/genai";
import { SYSTEM_INSTRUCTION, getWordCardQuestions } from "../constants";
import { Message, MessageRole, CardCombination, ApiSettings } from "../types";

export interface InlineImageData {
  mimeType: string;
  data: string;
}

// Resolve effective API key (user-configured BYOK takes precedence, optional env fallback for Google)
export const getEffectiveApiKey = (apiSettings: ApiSettings): string => {
  const userKey = apiSettings.apiKey.trim();
  if (userKey) return userKey;
  if (apiSettings.provider === 'google') {
    return (process.env.API_KEY || '').trim();
  }
  return '';
};

// Fetch an OH card image from public assets and convert to base64 inlineData for multimodal Gemini input
export const fetchImageAsInlineData = async (url: string): Promise<InlineImageData | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch card image: ${response.status}`);
    }
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }
    const base64 = btoa(binary);
    return {
      mimeType: blob.type || 'image/jpeg',
      data: base64,
    };
  } catch (error) {
    console.warn("Could not load OH card image for multimodal context, falling back to text-only:", error);
    return null;
  }
};

// Helper to create the initial prompt context based on OH卡提问参考手册
export const createInitialContext = (cards: CardCombination, hasImageAttached = false): string => {
  const suggestedQuestions = getWordCardQuestions(cards.word.text);

  return `
[系统事件] 用户抽到了两张OH卡：

1. 图像卡：编号 #${cards.image.index + 1}
   - ${hasImageAttached
      ? '已随本条消息附上真实的 OH 图像卡画面，你可以观察画面中的人物、场景、色彩与细节，以便在后续对话中提出更贴合画面细节的开放式提问（但切忌替用户解读或定性画面含义）'
      : '这是一张实际的OH卡图像，用户可以看到具体画面内容'}

2. 文字卡：「${cards.word.text}」
   - 编号 #${cards.word.index}

## 引导建议

根据OH卡提问参考手册，针对文字卡「${cards.word.text}」，可以考虑以下提问方向：
${suggestedQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}

## 图像卡通用引导提问

- 这张图上画的是什么？哪些部分吸引了你的注意？
- 图上什么部分最吸引你的注意力？为什么？
- 如果你置身于这个场景，你会在哪里？你会看到什么？
- 这张图让你联想到哪些生命经验？

## 图文结合引导

- 这张图片和「${cards.word.text}」这个词之间，你看到什么联系？
- 如果这张图代表你目前的状态，「${cards.word.text}」是什么角色？

请以温和、开放、非评判的态度，邀请用户分享他们看到这个组合的第一直觉和感受。记住：
- 不要解读卡牌的意义，让用户自己发现
- 循序渐进，从表层感受开始
- 保持简洁自然的对话风格
  `.trim();
};

// Google Gemini Chat 实例
export const getGeminiChat = (history: Message[], apiSettings: ApiSettings): Chat => {
  const apiKey = getEffectiveApiKey(apiSettings);
  const ai = new GoogleGenAI({ apiKey });

  // Convert app history to Gemini history format
  const geminiHistory = history.map(msg => ({
    role: msg.role === MessageRole.USER ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  const modelName = apiSettings.modelName.trim() || 'gemini-2.5-flash';

  return ai.chats.create({
    model: modelName,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
    history: geminiHistory,
  });
};

// Prime a Gemini chat session with the drawn OH card image (multimodal inlineData) + text prompt
export const primeGeminiChat = async (chat: Chat, cards: CardCombination): Promise<void> => {
  const inlineData = await fetchImageAsInlineData(cards.image.url);
  const hiddenContext = createInitialContext(cards, Boolean(inlineData));

  if (inlineData) {
    try {
      const parts: Part[] = [
        { text: hiddenContext },
        { inlineData },
      ];
      await chat.sendMessage({ message: parts });
      return;
    } catch (error) {
      console.warn("Multimodal Gemini priming failed, retrying with text-only context:", error);
    }
  }

  try {
    await chat.sendMessage({ message: createInitialContext(cards, false) });
  } catch (error) {
    console.error("Failed to prime Gemini chat:", error);
  }
};

export const sendMessageToGemini = async (chat: Chat, message: string): Promise<string> => {
  try {
    const response = await chat.sendMessage({
      message,
    });
    return response.text || "抱歉，我现在无法回应，请稍后再试。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "连接断开或 API Key 无效，请检查设置与网络后重试。";
  }
};

// OpenAI 兼容 API 调用
export const sendMessageToOpenAI = async (
  messages: { role: string; content: string }[],
  apiSettings: ApiSettings,
  cards?: CardCombination
): Promise<string> => {
  try {
    const endpoint = apiSettings.apiEndpoint.trim().replace(/\/+$/, '');
    const systemMessages: { role: string; content: string }[] = [
      { role: 'system', content: SYSTEM_INSTRUCTION },
    ];

    if (cards) {
      systemMessages.push({
        role: 'system',
        content: createInitialContext(cards, false),
      });
    }

    const response = await fetch(`${endpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiSettings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: apiSettings.modelName.trim() || 'gpt-4o-mini',
        messages: [...systemMessages, ...messages],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API Error:', error);
      return `API 请求失败 (${response.status})，请检查 API Key、端点和模型名称。`;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "抱歉，我现在无法回应，请稍后再试。";
  } catch (error) {
    console.error("OpenAI API Error:", error);
    return "连接断开，请检查网络设置或 API 配置。";
  }
};

// 通用消息发送函数，根据 provider 选择不同的 API
export const sendMessage = async (
  chatInstance: Chat | null,
  message: string,
  allMessages: Message[],
  apiSettings: ApiSettings,
  cards?: CardCombination
): Promise<string> => {
  const effectiveKey = getEffectiveApiKey(apiSettings);
  if (!effectiveKey) {
    return "请先在设置中配置 API Key，即可开启 AI 引导对话。点击下方「配置 API Key」或左下角设置图标即可完成配置（Key 仅保存在你的本地浏览器）。";
  }

  if (apiSettings.provider === 'google') {
    if (!chatInstance) {
      const fallbackChat = getGeminiChat(allMessages.slice(0, -1), apiSettings);
      if (cards) {
        await primeGeminiChat(fallbackChat, cards);
      }
      return sendMessageToGemini(fallbackChat, message);
    }
    return sendMessageToGemini(chatInstance, message);
  }

  if (apiSettings.provider === 'openai' || apiSettings.provider === 'custom') {
    const openaiMessages = allMessages.map(msg => ({
      role: msg.role === MessageRole.USER ? 'user' : 'assistant',
      content: msg.text,
    }));

    // Ensure current message is present once (avoid duplicate if already included in allMessages)
    const lastMsg = openaiMessages[openaiMessages.length - 1];
    if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== message) {
      openaiMessages.push({ role: 'user', content: message });
    }

    return sendMessageToOpenAI(openaiMessages, apiSettings, cards);
  }

  return "未知的 API 提供商配置，请在设置中重新选择。";
};
