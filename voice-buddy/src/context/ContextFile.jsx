import React, { createContext, useEffect, useState } from "react";
import { api } from "../api";

export const Context = createContext();

const STORAGE_KEY = "currentConversationId";

const ContextProvider = ({ children }) => {
  const [input, setInput] = useState("");
  const [conversations, setConversations] = useState([]);
  const [currentId, setCurrentId] = useState(() => Number(localStorage.getItem(STORAGE_KEY)) || null);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pendingMessage, setPendingMessage] = useState("");
  const [error, setError] = useState("");
  const [generatedContent, setGeneratedContent] = useState(null);
  const [showResultPage, setShowResultPage] = useState(false);
  const [presets, setPresets] = useState({});

  const currentConversation = conversations.find((c) => c.id === currentId) || null;

  useEffect(() => {
    api.chats().then((data) => setConversations(data.chats)).catch((e) => setError(e.message));
    api.presets().then((data) => setPresets(data.presets)).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (currentId) localStorage.setItem(STORAGE_KEY, currentId);
    else localStorage.removeItem(STORAGE_KEY);
  }, [currentId]);

  const setCurrentConversation = (conversation) => {
    setError("");
    setCurrentId(conversation?.id ?? null);
  };

  const newChat = () => {
    setCurrentConversation(null);
    setShowResults(false);
    setInput("");
    setGeneratedContent(null);
    setShowResultPage(false);
  };

  // Sends the typed message, or generates content when a format is given
  const onSent = async (specificPrompt = null, format = null) => {
    const message = (specificPrompt || input).trim();
    if (loading || (!format && !message)) return;

    setLoading(true);
    setError("");
    setShowResults(true);
    try {
      if (format) {
        const { content } = await api.generate(currentId, format);
        setGeneratedContent(content);
        setShowResultPage(true);
        return;
      }

      setInput("");
      setPendingMessage(message);
      const startedIn = currentId;
      const { chat } = startedIn ? await api.sendMessage(startedIn, message) : await api.createChat(message);
      setConversations((previous) =>
        startedIn ? previous.map((c) => (c.id === chat.id ? chat : c)) : [...previous, chat]
      );
      // Don't pull the user back if they switched chats while waiting
      setCurrentId((id) => (id === startedIn ? chat.id : id));
    } catch (e) {
      setError(e.message);
      if (!format) setInput(message); // give the text back so it isn't lost
    } finally {
      setPendingMessage("");
      setLoading(false);
    }
  };

  const deleteConversation = async (id) => {
    try {
      await api.deleteChat(id);
      setConversations((previous) => previous.filter((c) => c.id !== id));
      if (id === currentId) newChat();
    } catch (e) {
      setError(e.message);
    }
  };

  const updateConversationTitle = async (id, title) => {
    try {
      await api.renameChat(id, title);
      setConversations((previous) => previous.map((c) => (c.id === id ? { ...c, title } : c)));
    } catch (e) {
      setError(e.message);
    }
  };

  const savePreset = async (format, preset) => {
    await api.savePreset(format, preset);
    setPresets((previous) => ({ ...previous, [format]: preset }));
  };

  const editContentWithAI = async (content, instructions) => (await api.edit(content, instructions)).content;

  const contextValue = {
    input,
    setInput,
    conversations,
    currentConversation,
    setCurrentConversation,
    showResults,
    setShowResults,
    loading,
    pendingMessage,
    error,
    onSent,
    newChat,
    generatedContent,
    setGeneratedContent,
    showResultPage,
    setShowResultPage,
    editContentWithAI,
    presets,
    savePreset,
    deleteConversation,
    updateConversationTitle,
  };

  return <Context.Provider value={contextValue}>{children}</Context.Provider>;
};

export default ContextProvider;
