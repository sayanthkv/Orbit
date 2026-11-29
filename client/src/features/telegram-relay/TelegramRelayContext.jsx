import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../../lib/api';

const TelegramRelayContext = createContext(null);

export const TelegramRelayProvider = ({ children }) => {
  const [config, setConfig] = useState({
    configured: false,
    hasUserConfig: false,
    hasServerDefault: false,
    botTokenMasked: '',
    chatId: '',
    protectContentDefault: false,
    silentDefault: false,
  });
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState(null);
  const [transitLog, setTransitLog] = useState([]); // Ephemeral session-only transit receipts

  // Fetch current config status from server
  const fetchConfig = useCallback(async () => {
    try {
      setLoadingConfig(true);
      const res = await api.get('/telegram-relay/config');
      if (res.success && res.data) {
        setConfig(res.data);
      }
    } catch (err) {
      console.error('Failed to load Telegram Relay config:', err);
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  // Test credentials (ephemeral or stored)
  const testConnection = async (credentials = {}) => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await api.post('/telegram-relay/test-connection', credentials);
      if (res.success) {
        setTestResult({ success: true, data: res.data, message: res.message });
        return { success: true, data: res.data };
      }
      setTestResult({ success: false, message: res.message });
      return { success: false, message: res.message };
    } catch (err) {
      const msg = err.message || 'Connection test failed.';
      setTestResult({ success: false, message: msg });
      return { success: false, message: msg };
    } finally {
      setIsTesting(false);
    }
  };

  // Save credentials to user profile (AES-256-GCM encrypted in DB)
  const saveConfig = async (formData) => {
    try {
      const res = await api.post('/telegram-relay/config', formData);
      if (res.success) {
        await fetchConfig();
        return { success: true };
      }
      return { success: false, message: res.message };
    } catch (err) {
      return { success: false, message: err.message || 'Failed to save config.' };
    }
  };

  // Clear credentials
  const clearConfig = async () => {
    try {
      const res = await api.delete('/telegram-relay/config');
      if (res.success) {
        await fetchConfig();
        return { success: true };
      }
      return { success: false, message: res.message };
    } catch (err) {
      return { success: false, message: err.message || 'Failed to wipe config.' };
    }
  };

  // Dispatch file directly to Telegram (Zero disk persistence)
  const dispatchMedia = async (file, options = {}) => {
    setIsDispatching(true);
    setDispatchError(null);

    const formData = new FormData();
    formData.append('file', file);

    if (options.caption) formData.append('caption', options.caption);
    if (options.protectContent !== undefined) formData.append('protectContent', options.protectContent);
    if (options.silent !== undefined) formData.append('silent', options.silent);
    if (options.asDocument !== undefined) formData.append('asDocument', options.asDocument);

    // Ephemeral override credentials (if provided in session)
    if (options.botToken) formData.append('botToken', options.botToken);
    if (options.chatId) formData.append('chatId', options.chatId);

    try {
      const res = await api.post('/telegram-relay/dispatch', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000, // 60s timeout for large media up to 50MB
      });

      if (res.success && res.data) {
        // Record receipt in ephemeral session log (never stored on server disk or DB)
        setTransitLog((prev) => [res.data, ...prev]);
        return { success: true, receipt: res.data };
      }

      throw new Error(res.message || 'Dispatch failed.');
    } catch (err) {
      const msg = err.message || 'Failed to dispatch file to Telegram.';
      setDispatchError(msg);
      return { success: false, message: msg };
    } finally {
      setIsDispatching(false);
    }
  };

  const clearTransitLog = () => {
    setTransitLog([]);
  };

  return (
    <TelegramRelayContext.Provider
      value={{
        config,
        loadingConfig,
        fetchConfig,
        saveConfig,
        clearConfig,
        isTesting,
        testResult,
        testConnection,
        isDispatching,
        dispatchError,
        dispatchMedia,
        transitLog,
        clearTransitLog,
      }}
    >
      {children}
    </TelegramRelayContext.Provider>
  );
};

export const useTelegramRelay = () => {
  const context = useContext(TelegramRelayContext);
  if (!context) {
    throw new Error('useTelegramRelay must be used within a TelegramRelayProvider');
  }
  return context;
};
