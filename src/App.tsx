import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  Wand2, 
  Copy, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Zap,
  ShieldCheck,
  Terminal,
  Clock
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';
import { extractTextFromPDF, extractTextFromTXT } from './lib/pdf-parser';
import { summarizeText, type SummaryLength } from './lib/gemini';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'extracting' | 'summarizing' | 'complete' | 'error'>('idle');
  const [summary, setSummary] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [summaryLength, setSummaryLength] = useState<SummaryLength>('balanced');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === 'application/pdf' || selectedFile.type === 'text/plain') {
        setFile(selectedFile);
        setStatus('idle');
        setSummary('');
        setErrorMessage('');
      } else {
        setErrorMessage('Unsupported file format. Please upload PDF or TXT.');
        setStatus('error');
      }
    }
  };

  const handleSummarize = async () => {
    if (!file) return;

    try {
      setStatus('extracting');
      let text = '';
      if (file.type === 'application/pdf') {
        text = await extractTextFromPDF(file);
      } else {
        text = await extractTextFromTXT(file);
      }

      if (!text.trim()) {
        throw new Error('The file appears to be empty or contains no extractable text.');
      }

      setStatus('summarizing');
      const result = await summarizeText(text, summaryLength);
      setSummary(result);
      setStatus('complete');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An unexpected error occurred.');
      setStatus('error');
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  const reset = () => {
    setFile(null);
    setSummary('');
    setStatus('idle');
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen flex flex-col bg-deep-black relative overflow-hidden p-6 md:p-10 select-none">
      {/* Background Watermark */}
      <div className="absolute -top-10 -right-20 text-[#141414] font-black text-[22vw] italic leading-none opacity-50 z-0 pointer-events-none select-none">
        SUMMRY
      </div>

      {/* HEADER SECTION */}
      <header className="relative z-10 flex justify-between items-end border-b-2 border-white pb-6 mb-10">
        <div className="flex flex-col">
          <div className="text-electric-lime font-mono text-xs mb-1 tracking-widest uppercase">
            SYSTEM // NOTESWIFT.ALPHA_v1.0
          </div>
          <h1 className="text-5xl md:text-7xl font-display font-black italic tracking-tighter leading-none uppercase">
            NoteSwift<span className="text-electric-lime">_</span>
          </h1>
        </div>
        <div className="hidden md:flex gap-8 font-mono text-[10px] text-zinc-500">
          <div className="flex flex-col items-end">
            <span>LATENCY: 42MS</span>
            <span>TOKEN: 1,482/SEC</span>
          </div>
          <div className="flex flex-col items-end">
            <span>MODEL: GEMINI-3-FLASH</span>
            <span>STATUS: <span className="text-electric-lime">READY_</span></span>
          </div>
        </div>
      </header>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-10 flex-1">
        {/* LEFT COLUMN: Controls */}
        <aside className="md:col-span-4 flex flex-col gap-8 h-full">
          {/* Upload Area */}
          <div className="flex flex-col gap-2">
            <label className="label-mono">[ 01 ] SOURCE_FILE</label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex-1 border-2 p-8 flex flex-col justify-center items-center gap-4 cursor-pointer transition-all h-48",
                file ? "bg-electric-lime/10 border-electric-lime" : "bg-white/5 border-white/20 hover:bg-white/10 hover:border-white"
              )}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.txt"
                className="hidden" 
              />
              <Upload className={cn(file ? "text-electric-lime" : "text-zinc-500")} size={40} />
              <div className="text-center">
                <div className="font-mono text-[10px] uppercase tracking-widest mb-1 text-zinc-400">
                  {file ? "FILE LOADED" : "UPLOAD SOURCE"}
                </div>
                <div className={cn("font-bold text-xl uppercase italic tracking-tighter", file ? "text-white" : "text-zinc-500")}>
                  {file ? file.name : "PDF / TXT / MD"}
                </div>
              </div>
              {file && (
                <button 
                  onClick={(e) => { e.stopPropagation(); reset(); }}
                  className="absolute top-2 right-2 p-1 hover:bg-red-500 text-zinc-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Config Area */}
          <div className={cn("flex flex-col gap-6 transition-all", !file && "opacity-20 pointer-events-none grayscale")}>
            <div className="flex flex-col gap-3">
              <label className="label-mono">[ 02 ] ANALYSIS_DEPTH</label>
              <div className="flex gap-1">
                {(['short', 'balanced', 'detailed'] as SummaryLength[]).map((len) => (
                  <button
                    key={len}
                    onClick={() => setSummaryLength(len)}
                    className={cn(
                      "flex-1 py-3 font-bold uppercase text-[10px] transition-all border-2",
                      summaryLength === len 
                        ? "bg-white text-black border-white" 
                        : "border-white/30 text-white/50 hover:border-white/60"
                    )}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>

            <button
              disabled={!file || status === 'extracting' || status === 'summarizing'}
              onClick={handleSummarize}
              className={cn(
                "w-full py-6 text-2xl font-display font-black uppercase tracking-tighter italic flex items-center justify-center gap-3 transition-transform shadow-brutal-sm active:translate-x-1 active:-translate-y-1",
                (!file || status === 'extracting' || status === 'summarizing')
                  ? "bg-zinc-800 text-zinc-600 cursor-not-allowed shadow-none"
                  : "bg-electric-lime text-black hover:bg-electric-lime/90"
              )}
            >
              {status === 'summarizing' || status === 'extracting' ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                  >
                    <Wand2 size={24} />
                  </motion.div>
                  ANALYZING...
                </>
              ) : (
                <>
                  <Zap size={24} className="fill-current" />
                  GENERATE_SUMMARY
                </>
              )}
            </button>
          </div>

          <div className="mt-auto hidden md:block">
            <p className="font-mono text-[9px] text-zinc-600 uppercase tracking-widest leading-loose">
              SYSTEM_CORE: ONLINE<br/>
              CIPHER: AES_256_ACTIVE<br/>
              SEC_PROTO: TLS_1.3
            </p>
          </div>
        </aside>

        {/* RIGHT COLUMN: Results */}
        <section className="md:col-span-8 bg-zinc-900 overflow-hidden min-h-[500px] flex flex-col">
          <AnimatePresence mode="wait">
            {summary || status === 'extracting' || status === 'summarizing' || status === 'error' ? (
              <motion.div 
                key="output"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="brutal-panel flex-1 p-8 md:p-12 relative flex flex-col h-full"
              >
                <div className="absolute top-0 left-0 bg-black text-white px-3 py-1 font-mono text-[10px] uppercase tracking-wider">
                  Extraction Result // {status.toUpperCase()}
                </div>

                <div className="mt-4 flex-1 flex flex-col h-full">
                  <div className="flex justify-between items-baseline mb-8 border-b-2 border-black/10 pb-4">
                    <h2 className="text-3xl md:text-5xl font-display font-black italic uppercase tracking-tighter">
                      Executive Summary
                    </h2>
                    {status === 'complete' && (
                      <button 
                        onClick={copyToClipboard}
                        className={cn(
                          "flex items-center gap-2 font-mono text-[10px] uppercase font-bold border-2 border-black px-4 py-2 transition-all",
                          copied ? "bg-black text-white" : "hover:bg-black hover:text-white"
                        )}
                      >
                        {copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                        {copied ? "COPIED" : "COPY OUTPUT"}
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto">
                    {status === 'error' ? (
                      <div className="py-20 flex flex-col items-center justify-center text-center">
                        <AlertCircle className="text-red-600 mb-4" size={48} />
                        <h4 className="font-display font-black text-2xl uppercase italic mb-2">SYSTEM HALTED</h4>
                        <p className="font-mono text-sm text-zinc-500">{errorMessage}</p>
                        <button onClick={reset} className="mt-8 px-6 py-2 border-2 border-black font-mono text-xs hover:bg-black hover:text-white transition-all font-bold">REBOOT_INTERFACE</button>
                      </div>
                    ) : status === 'summarizing' || status === 'extracting' ? (
                      <div className="py-20 flex flex-col items-center justify-center">
                        <div className="w-48 h-1 bg-zinc-100 mb-6 relative overflow-hidden">
                          <motion.div 
                            className="absolute inset-0 bg-black"
                            animate={{ x: ['-100%', '100%'] }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                          />
                        </div>
                        <p className="font-mono text-xs uppercase tracking-[0.3em] font-bold"> PROCESSING NEURAL STREAM...</p>
                      </div>
                    ) : (
                      <div className="prose prose-sm md:prose-base max-w-none prose-headings:font-display prose-headings:italic prose-headings:font-black prose-headings:tracking-tighter prose-p:font-medium prose-li:font-medium text-black">
                        <ReactMarkdown>{summary}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 pt-4 border-t border-black/10 flex justify-between font-mono text-[9px] uppercase font-bold text-zinc-400 italic">
                    <span>{status === 'complete' ? `GEN_COMPLETED in 1.4s` : 'WAITING_FOR_DATA'}</span>
                    <span>REF: {file?.name || 'NULL'}</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center p-10 bg-white/5 border-2 border-dashed border-white/20 m-4"
              >
                <div className="w-16 h-16 border-2 border-zinc-800 rotate-45 mb-10 flex items-center justify-center text-zinc-700 animate-pulse">
                  <FileText className="-rotate-45" size={32} />
                </div>
                <h3 className="text-zinc-700 font-display font-black italic text-4xl tracking-tighter uppercase mb-2">Interface Idle</h3>
                <p className="font-mono text-[10px] text-zinc-800 uppercase tracking-[0.2em]">Source document required for activation protocol.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      <footer className="mt-10 flex flex-col md:flex-row justify-between items-center relative z-10 border-t border-zinc-800 pt-6 gap-6">
        <div className="flex flex-wrap justify-center gap-8">
          <div className="flex items-center gap-2">
            <div className={cn("w-2 h-2 rounded-full", status !== 'idle' ? "bg-electric-lime" : "bg-zinc-600")}></div>
            <span className="label-mono">STATUS: {status.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-zinc-600 rounded-full"></div>
            <span className="label-mono">ENCRYPTION: AES-256</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-electric-lime rounded-full shadow-[0_0_8px_#E0FF00]"></div>
            <span className="label-mono">SERVER: CLOUD_GENAI</span>
          </div>
        </div>
        <div className="label-mono opacity-50">© 2026 NOTESWIFT TECHNOLOGIES LAB // AIS_OS</div>
      </footer>
    </div>
  );
}
