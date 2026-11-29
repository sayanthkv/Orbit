import React, { useState, useEffect } from 'react';
import { useTelegramRelay } from '../TelegramRelayContext';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import {
  ShieldCheck,
  Key,
  Radio,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Trash2,
  X,
  Lock,
} from 'lucide-react';

export const TelegramConfigModal = ({ isOpen, onClose }) => {
  const {
    config,
    saveConfig,
    clearConfig,
    testConnection,
    isTesting,
    testResult,
  } = useTelegramRelay();

  const [botToken, setBotToken] = useState('');
  const [chatId, setChatId] = useState('');
  const [protectContentDefault, setProtectContentDefault] = useState(false);
  const [silentDefault, setSilentDefault] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setChatId(config.chatId || '');
      setProtectContentDefault(config.protectContentDefault || false);
      setSilentDefault(config.silentDefault || false);
      setBotToken('');
      setFormError('');
      setSaveSuccess(false);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setFormError('');
    const tokenToTest = botToken.trim() || undefined;
    const chatToTest = chatId.trim() || undefined;

    if (!tokenToTest && !config.configured) {
      setFormError('Please enter a Bot Token to test.');
      return;
    }

    await testConnection({ botToken: tokenToTest, chatId: chatToTest });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!botToken.trim() && !config.hasUserConfig) {
      setFormError('Bot Token is required.');
      return;
    }

    if (!chatId.trim()) {
      setFormError('Target Channel or Chat ID is required.');
      return;
    }

    setIsSaving(true);
    const res = await saveConfig({
      botToken: botToken.trim() || undefined,
      chatId: chatId.trim(),
      protectContentDefault,
      silentDefault,
    });
    setIsSaving(false);

    if (res.success) {
      setSaveSuccess(true);
      setTimeout(() => {
        onClose();
      }, 900);
    } else {
      setFormError(res.message);
    }
  };

  const handleWipe = async () => {
    if (window.confirm('Are you sure you want to remove your saved Telegram credentials from Orbit?')) {
      await clearConfig();
      setBotToken('');
      setChatId('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-[#121217] border border-zinc-200/90 dark:border-white/10 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-white font-display">
                Telegram Relay Settings
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Encrypted in-memory dispatch pipeline
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto py-4 space-y-5 flex-1 pr-1">
          {/* Quick Setup Guide Accordion */}
          <div className="rounded-2xl bg-blue-50/50 dark:bg-blue-500/5 border border-blue-200/60 dark:border-blue-500/15 p-3.5 text-xs">
            <div
              className="flex items-center justify-between cursor-pointer font-bold text-blue-900 dark:text-blue-300 select-none"
              onClick={() => setShowTutorial(!showTutorial)}
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>How to link your private Telegram channel</span>
              </div>
              <span className="text-[11px] underline">
                {showTutorial ? 'Hide guide' : 'Show 3-step guide'}
              </span>
            </div>

            {showTutorial && (
              <ol className="list-decimal list-inside space-y-2 pt-3 text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-blue-200/50 dark:border-blue-500/15 mt-3">
                <li>
                  Open Telegram and search for{' '}
                  <strong className="text-blue-600 dark:text-blue-400">@BotFather</strong>. Send{' '}
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-white/10 font-mono text-[11px]">
                    /newbot
                  </code>{' '}
                  and copy your secret API Token.
                </li>
                <li>
                  Create your private channel (or use an existing one), tap{' '}
                  <strong>Channel Settings → Administrators → Add Admin</strong>, search for your
                  bot, and ensure <strong>&quot;Post Messages&quot;</strong> is enabled.
                </li>
                <li>
                  Your Channel ID usually starts with <strong>-100</strong> (e.g.{' '}
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-white/10 font-mono text-[11px]">
                    -1001234567890
                  </code>
                  ) or public username{' '}
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-white/10 font-mono text-[11px]">
                    @channelname
                  </code>
                  .
                </li>
              </ol>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {/* Bot Token Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-500" />
                  Bot Token
                </label>
                {config.botTokenMasked && (
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                    Saved: {config.botTokenMasked}
                  </span>
                )}
              </div>
              <Input
                type="password"
                placeholder={
                  config.botTokenMasked
                    ? '•••••••••••••••••••••••••••••••• (Leave blank to keep saved token)'
                    : '123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ'
                }
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                autoComplete="off"
              />
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                AES-256-GCM encrypted in database. Zero plaintext exposure.
              </p>
            </div>

            {/* Target Chat/Channel ID */}
            <div>
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                <Radio className="w-3.5 h-3.5 text-blue-500" />
                Target Private Channel / Chat ID
              </label>
              <Input
                type="text"
                placeholder="-1001234567890 or @private_channel"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                required
              />
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                Channel ID must start with <strong>-100</strong> or personal chat user ID.
              </p>
            </div>

            {/* Security Toggles */}
            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-3 p-3 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 cursor-pointer hover:border-zinc-300 dark:hover:border-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={protectContentDefault}
                  onChange={(e) => setProtectContentDefault(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    Anti-Leak Content Protection (Recommended)
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Instructs Telegram to prevent copying, saving, and forwarding media out of the
                    channel.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl bg-zinc-50 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 cursor-pointer hover:border-zinc-300 dark:hover:border-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={silentDefault}
                  onChange={(e) => setSilentDefault(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-zinc-900 dark:text-white">
                    Silent Dispatch by default
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Delivers uploads silently without triggering notification bells on your devices.
                  </p>
                </div>
              </label>
            </div>

            {/* Test Connection Button & Result */}
            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs font-bold"
                isLoading={isTesting}
                onClick={handleTest}
              >
                Test Connection & Channel Access
              </Button>

              {testResult && (
                <div
                  className={`mt-2.5 p-3 rounded-xl text-xs flex items-start gap-2.5 ${
                    testResult.success
                      ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">
                      {testResult.success ? 'Verified Connection' : 'Connection Error'}
                    </p>
                    <p className="text-[11px] mt-0.5 leading-relaxed">
                      {testResult.success
                        ? `Bot @${testResult.data.bot.username} successfully reached channel: ${
                            testResult.data.chat?.title || testResult.data.chat?.id || 'Target'
                          }`
                        : testResult.message}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 font-medium">
                {formError}
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-white/5">
              {config.hasUserConfig ? (
                <button
                  type="button"
                  onClick={handleWipe}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Wipe Saved Credentials
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="md" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSaving}
                  className="shadow-md shadow-blue-500/20 bg-blue-600 hover:bg-blue-500 text-white"
                >
                  {saveSuccess ? 'Saved!' : 'Save & Encrypt'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TelegramConfigModal;
