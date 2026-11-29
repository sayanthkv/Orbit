import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TelegramRelayProvider, useTelegramRelay } from './TelegramRelayContext';
import TelegramConfigModal from './modals/TelegramConfigModal';
import ParallaxBackground from '../../components/parallax/ParallaxBackground';
import ParallaxCard from '../../components/parallax/ParallaxCard';
import Button from '../../components/Button';
import {
  Send,
  UploadCloud,
  ShieldCheck,
  Lock,
  ArrowLeft,
  Settings,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Trash2,
  EyeOff,
  BellOff,
  Layers,
  Fingerprint,
  Clock,
  Sparkles,
} from 'lucide-react';

const TelegramRelayContent = () => {
  const {
    config,
    loadingConfig,
    isDispatching,
    dispatchError,
    dispatchMedia,
    transitLog,
    clearTransitLog,
  } = useTelegramRelay();

  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [protectContent, setProtectContent] = useState(true);
  const [silent, setSilent] = useState(false);
  const [asDocument, setAsDocument] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [successReceipt, setSuccessReceipt] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (config.configured) {
      setProtectContent(config.protectContentDefault);
      setSilent(config.silentDefault);
    }
  }, [config]);

  // Handle file selection
  const handleSelectFile = (selectedFile) => {
    if (!selectedFile) return;

    if (selectedFile.size > 50 * 1024 * 1024) {
      alert('File exceeds standard Telegram Bot API limit of 50MB. Please choose a file under 50MB.');
      return;
    }

    setFile(selectedFile);
    setSuccessReceipt(null);

    // Create preview for images or videos
    if (selectedFile.type.startsWith('image/')) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreview({ type: 'image', url });
    } else if (selectedFile.type.startsWith('video/')) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreview({ type: 'video', url });
    } else if (selectedFile.type.startsWith('audio/')) {
      setFilePreview({ type: 'audio', url: null });
    } else {
      setFilePreview({ type: 'document', url: null });
    }
  };

  const clearSelectedFile = () => {
    if (filePreview?.url) {
      URL.revokeObjectURL(filePreview.url);
    }
    setFile(null);
    setFilePreview(null);
    setSuccessReceipt(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!file) return;

    if (!config.configured) {
      setIsConfigOpen(true);
      return;
    }

    const res = await dispatchMedia(file, {
      caption,
      protectContent,
      silent,
      asDocument,
    });

    if (res.success) {
      setSuccessReceipt(res.receipt);
      clearSelectedFile();
      setCaption('');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen relative overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
      <ParallaxBackground />

      {/* Top App Header */}
      <div className="relative z-20 border-b border-zinc-200/80 dark:border-white/10 bg-white/70 dark:bg-[#0e0e12]/70 backdrop-blur-xl sticky top-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
              title="Return to Command Deck"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black text-zinc-900 dark:text-white font-display leading-tight">
                  Telegram Direct Relay
                </h1>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider hidden sm:block">
                  Zero-Storage Ephemeral Media Dispatcher
                </p>
              </div>
            </div>
          </div>

          {/* Right Action: Bot Configuration */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsConfigOpen(true)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                config.configured
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 animate-pulse'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  config.configured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{config.configured ? 'Channel Linked' : 'Configure Bot'}</span>
              <Settings className="w-3.5 h-3.5 ml-0.5 opacity-70" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="max-w-4xl w-full mx-auto p-4 sm:p-6 md:p-8 space-y-6 relative z-10 flex-1">
        {/* Zero-Leak Security Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold font-display">Zero Disk Writes</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Held in RAM only; no files saved to local server.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <Lock className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold font-display">TLS 1.3 Direct</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Encrypted transit directly to Telegram Cloud.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
              <EyeOff className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold font-display">Anti-Leak Lock</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Blocks forwarding & saving inside Telegram.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <Trash2 className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold font-display">Memory Zeroed</span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
              Buffer filled with zeroes instantly after dispatch.
            </p>
          </div>
        </div>

        {/* Upload & Dispatch Control Station */}
        <ParallaxCard
          depth={8}
          className="bg-white/90 dark:bg-[#121217]/90 border border-zinc-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-xl space-y-6"
        >
          {/* File Dropzone Area */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
              className="hidden"
              accept="image/*,video/*,audio/*,.pdf,.zip,.rar,.tar,.gz,.txt,.csv,.docx,.xlsx"
            />

            {!file ? (
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
                  dragActive
                    ? 'border-blue-500 bg-blue-500/10 scale-[0.99]'
                    : 'border-zinc-300 dark:border-white/15 hover:border-blue-500/60 dark:hover:border-blue-400/60 bg-zinc-50/50 dark:bg-white/3'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-inner">
                  <UploadCloud className="w-7 h-7 animate-bounce [animation-duration:2.5s]" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-white font-display">
                    Drop your photo, video, or file here
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    or click to browse from device (up to 50MB)
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  <span>Photos</span>
                  <span>•</span>
                  <span>Videos</span>
                  <span>•</span>
                  <span>Audio</span>
                  <span>•</span>
                  <span>Documents & Archives</span>
                </div>
              </div>
            ) : (
              /* Selected File Preview Box */
              <div className="rounded-3xl border border-zinc-200/90 dark:border-white/10 bg-zinc-50/80 dark:bg-white/5 p-4 sm:p-5 relative overflow-hidden space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      {filePreview?.type === 'image' && <ImageIcon className="w-6 h-6" />}
                      {filePreview?.type === 'video' && <Video className="w-6 h-6" />}
                      {filePreview?.type === 'audio' && <Music className="w-6 h-6" />}
                      {filePreview?.type === 'document' && <FileText className="w-6 h-6" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formatFileSize(file.size)} • {file.type || 'Binary Document'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={clearSelectedFile}
                    className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Visual Media Preview */}
                {filePreview?.type === 'image' && filePreview.url && (
                  <div className="rounded-2xl overflow-hidden max-h-64 border border-zinc-200/50 dark:border-white/5 bg-black/5 flex items-center justify-center">
                    <img
                      src={filePreview.url}
                      alt="Upload Preview"
                      className="max-h-64 object-contain rounded-2xl"
                    />
                  </div>
                )}

                {filePreview?.type === 'video' && filePreview.url && (
                  <div className="rounded-2xl overflow-hidden max-h-64 border border-zinc-200/50 dark:border-white/5 bg-black flex items-center justify-center">
                    <video
                      src={filePreview.url}
                      controls
                      className="max-h-64 w-full object-contain rounded-2xl"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form Controls & Toggles */}
          <form onSubmit={handleDispatch} className="space-y-4">
            {/* Optional Caption */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Caption / Note (Optional)
                </label>
                <span className="text-[10px] text-zinc-400">{caption.length}/1024</span>
              </div>
              <textarea
                rows={2}
                maxLength={1024}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a private note or caption to accompany this dispatch..."
                className="w-full text-xs rounded-2xl border border-zinc-300 dark:border-white/10 bg-white dark:bg-black/20 p-3 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Privacy Switches Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-zinc-50/80 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 cursor-pointer hover:border-zinc-300 dark:hover:border-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={protectContent}
                  onChange={(e) => setProtectContent(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1">
                    <EyeOff className="w-3 h-3 text-blue-500" />
                    Protect Content
                  </span>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Disables forwards, saving, & screenshots.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-zinc-50/80 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 cursor-pointer hover:border-zinc-300 dark:hover:border-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={silent}
                  onChange={(e) => setSilent(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1">
                    <BellOff className="w-3 h-3 text-blue-500" />
                    Silent Send
                  </span>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Delivers quietly without pinging notification.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-zinc-50/80 dark:bg-white/5 border border-zinc-200/80 dark:border-white/5 cursor-pointer hover:border-zinc-300 dark:hover:border-white/10 transition-colors">
                <input
                  type="checkbox"
                  checked={asDocument}
                  onChange={(e) => setAsDocument(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="text-xs">
                  <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1">
                    <Layers className="w-3 h-3 text-blue-500" />
                    Raw Uncompressed
                  </span>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Preserves original bitrates as file document.
                  </p>
                </div>
              </label>
            </div>

            {dispatchError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{dispatchError}</span>
              </div>
            )}

            {/* Submit Dispatch Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!file || isDispatching}
                isLoading={isDispatching}
                icon={Send}
                iconPosition="right"
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black shadow-lg shadow-blue-500/25 py-3.5"
              >
                {isDispatching ? 'Streaming to Telegram Cloud...' : 'Dispatch Directly to Telegram'}
              </Button>
            </div>
          </form>
        </ParallaxCard>

        {/* Instant Transfer Confirmation Receipt */}
        {successReceipt && (
          <div className="p-5 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-xl animate-fadeIn space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-extrabold font-display">
                  Dispatched Successfully to Telegram!
                </h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full font-bold">
                RAM Buffer Wiped
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase">
                  Destination Chat
                </span>
                <span className="font-bold text-zinc-900 dark:text-white">
                  {successReceipt.chat.title}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase">
                  Message ID
                </span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white">
                  #{successReceipt.messageId}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase">
                  Delivered At
                </span>
                <span className="font-medium text-zinc-900 dark:text-white">
                  {new Date(successReceipt.sentAt).toLocaleTimeString()}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block font-bold uppercase">
                  SHA-256 Verified
                </span>
                <span className="font-mono text-[10px] text-zinc-500 truncate block">
                  {successReceipt.fileDetails.sha256.slice(0, 16)}...
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Ephemeral Session Transfer Log */}
        {transitLog.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-blue-500" />
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-500 font-display">
                  Ephemeral Session Transfers ({transitLog.length})
                </h3>
              </div>
              <button
                onClick={clearTransitLog}
                className="text-[11px] text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors font-semibold"
              >
                Clear Log
              </button>
            </div>

            <div className="divide-y divide-zinc-200/80 dark:divide-white/5 rounded-3xl border border-zinc-200/80 dark:border-white/10 bg-white/70 dark:bg-[#121217]/70 backdrop-blur-xl overflow-hidden">
              {transitLog.map((item, idx) => (
                <div
                  key={`${item.messageId}-${idx}`}
                  className="p-3.5 sm:p-4 flex items-center justify-between gap-4 text-xs hover:bg-zinc-50/50 dark:hover:bg-white/2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Send className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-zinc-900 dark:text-white truncate">
                        {item.fileDetails.name}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {formatFileSize(item.fileDetails.size)} • {item.chat.title}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">
                      Delivered
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {new Date(item.sentAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Configuration Modal */}
      <TelegramConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
    </div>
  );
};

export const TelegramRelayPage = () => {
  return (
    <TelegramRelayProvider>
      <TelegramRelayContent />
    </TelegramRelayProvider>
  );
};

export default TelegramRelayPage;
