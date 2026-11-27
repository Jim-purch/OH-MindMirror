import React, { useRef, useEffect, useState } from 'react';
import { Message, MessageRole, CardCombination } from '../types';
import { exportInsightCardPng } from '../utils/exportInsightCard';

interface ChatAreaProps {
  messages: Message[];
  cards: CardCombination;
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  hasApiKey: boolean;
  onOpenSettings: () => void;
}

const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  cards,
  onSendMessage,
  isLoading,
  hasApiKey,
  onOpenSettings,
}) => {
  const [inputText, setInputText] = useState('');
  const [showCardPreview, setShowCardPreview] = useState(false);
  const [wordImageError, setWordImageError] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    setWordImageError(false);
  }, [cards.word.url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() && !isLoading) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };

  const downloadChat = () => {
    const content = messages
      .map((m) => `[${m.role === MessageRole.USER ? '我' : 'MindMirror'}]: ${m.text}`)
      .join('\n\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mind-mirror-session-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportPng = async () => {
    if (isExportingPng) return;
    setIsExportingPng(true);
    try {
      await exportInsightCardPng(cards, messages);
    } catch (error) {
      console.error('Failed to export insight card PNG:', error);
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Sticky Header with Card Mini-view */}
      <div className="flex-none bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-2 shadow-sm z-10">
        <div
          className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 rounded-lg p-1 -m-1 transition-colors min-w-0"
          onClick={() => setShowCardPreview(!showCardPreview)}
        >
          {/* 图像卡缩略图 */}
          <div className="w-10 h-10 rounded overflow-hidden border border-gray-200 shadow-sm shrink-0">
            <img src={cards.image.url} className="w-full h-full object-cover" alt="图像卡" />
          </div>
          {/* 文字卡缩略图 */}
          <div className="w-10 h-10 rounded overflow-hidden border border-amber-200 shadow-sm bg-amber-50 flex items-center justify-center shrink-0">
            {!wordImageError ? (
              <img
                src={cards.word.url}
                className="w-full h-full object-cover"
                alt={cards.word.text}
                onError={() => setWordImageError(true)}
              />
            ) : (
              <span className="text-xs font-bold text-amber-700">{cards.word.text}</span>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-gray-700 text-sm truncate">探索对话</h3>
            <p className="text-xs text-gray-500 truncate">
              图像卡 #{cards.image.index + 1} + 「{cards.word.text}」
            </p>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className={`w-4 h-4 text-gray-400 transition-transform shrink-0 ${showCardPreview ? 'rotate-180' : ''}`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        </div>

        {/* Export Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleExportPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            title="导出心语卡片 (PNG)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
              />
            </svg>
            <span className="hidden sm:inline">
              {isExportingPng ? '生成中...' : '导出心语卡片 (PNG)'}
            </span>
          </button>

          <button
            onClick={downloadChat}
            className="text-gray-500 hover:text-primary hover:bg-gray-100 rounded-full transition-colors p-2 cursor-pointer"
            title="下载对话记录 (.txt)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* 卡牌预览面板 */}
      {showCardPreview && (
        <div className="flex-none bg-gradient-to-b from-gray-50 to-white border-b border-gray-100 p-4 animate-fade-in">
          <div className="flex justify-center gap-6">
            {/* 图像卡 */}
            <div className="text-center">
              <div className="w-32 h-40 md:w-40 md:h-52 rounded-xl overflow-hidden border-2 border-indigo-200 shadow-lg">
                <img src={cards.image.url} className="w-full h-full object-cover" alt="图像卡" />
              </div>
              <p className="text-xs text-gray-500 mt-2">图像卡 #{cards.image.index + 1}</p>
            </div>
            {/* 文字卡 */}
            <div className="text-center">
              <div className="w-32 h-40 md:w-40 md:h-52 rounded-xl overflow-hidden border-2 border-amber-200 shadow-lg bg-amber-50 flex items-center justify-center">
                {!wordImageError ? (
                  <img
                    src={cards.word.url}
                    className="w-full h-full object-cover"
                    alt={cards.word.text}
                    onError={() => setWordImageError(true)}
                  />
                ) : (
                  <span className="text-2xl md:text-3xl font-bold text-amber-700">{cards.word.text}</span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-2">文字卡「{cards.word.text}」</p>
            </div>
          </div>
          <p className="text-center text-xs text-gray-400 mt-3">点击上方卡片区域可以收起预览</p>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        <div className="text-center py-4">
          <p className="text-xs text-gray-400 bg-gray-100 inline-block px-3 py-1 rounded-full">
            今天是 {new Date().toLocaleDateString()}
          </p>
        </div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`
                max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm whitespace-pre-wrap
                ${msg.role === MessageRole.USER
                  ? 'bg-primary text-white rounded-tr-none'
                  : 'bg-white text-gray-700 border border-gray-100 rounded-tl-none'}
              `}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Non-intrusive BYOK Demo Guidance Banner */}
      {!hasApiKey && (
        <div className="flex-none px-4 pt-3 bg-white border-t border-indigo-100/80">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-indigo-50/70 border border-indigo-200/70 rounded-xl px-4 py-2.5">
            <div className="flex items-start sm:items-center gap-2 text-xs text-indigo-900/90 leading-relaxed">
              <span className="text-base leading-none mt-0.5 sm:mt-0">✨</span>
              <span>
                当前为体验模式，可自由抽卡观照与导出心语卡片。配置自己的{' '}
                <strong className="font-semibold">Gemini / OpenAI 兼容 API Key</strong>{' '}
                即可开启 AI 引导师深度对话（仅本地存储，隐私安全）。
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="shrink-0 self-start sm:self-center px-3.5 py-1.5 text-xs font-medium bg-primary hover:bg-indigo-600 text-white rounded-full shadow-sm transition-colors cursor-pointer"
            >
              配置 API Key
            </button>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex-none bg-white p-4 border-t border-gray-200">
        <form onSubmit={handleSubmit} className="flex gap-2 max-w-4xl mx-auto">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={hasApiKey ? '输入你的想法与感受...' : '输入你的感受（配置 API Key 后可获得 AI 引导回应）...'}
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className="bg-primary text-white rounded-full p-2.5 hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="发送"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatArea;
