
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Building2, 
  MessageSquare, 
  TrendingUp, 
  Calculator, 
  Info, 
  Send, 
  Loader2, 
  X, 
  CheckCircle2, 
  FileText, 
  ArrowUpRight, 
  Upload, 
  FileSearch, 
  Paperclip, 
  Activity, 
  Trophy, 
  GraduationCap, 
  Star, 
  LayoutDashboard, 
  Award, 
  Globe, 
  Coins, 
  Gavel, 
  BrainCircuit, 
  Sparkle, 
  Lock, 
  Cpu, 
  Save, 
  Wand2,
  Key,
  ShieldCheck,
  Moon,
  Sun,
  Radio,
  Wifi,
  History,
  AlertCircle,
  BookCheck,
  Settings,
  ShieldEllipsis,
  Copy,
  Download,
  Image as ImageIcon,
  ExternalLink,
  PieChart,
  Zap,
  Target,
  Search,
  AlertTriangle,
  Lightbulb,
  ChevronRight,
  ListChecks,
  BookOpen,
  MousePointer2,
  HelpCircle
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import ReactMarkdown from 'react-markdown';

// --- Types ---
interface Message {
  role: 'user' | 'model';
  text: string;
  imageUrl?: string;
  groundingSources?: { title: string; uri: string }[];
  filePreview?: {
    name: string;
    type: string;
    url: string;
  };
  quizData?: QuizQuestion[];
  quizContext?: string; 
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface UserStats {
  points: number;
  level: string;
  completedQuizzes: number;
  correctAnswers: number;
  totalQuestions: number;
  progress: {
    intro: number;
    intermediate: number;
    advanced: number;
  };
}

type ViewType = 'chat' | 'analysis' | 'simulation' | 'dashboard';
type ThemeType = 'light' | 'dark';

// --- Constants ---
const APP_TITLE = "EcoValue AI: 부동산 가치 판독 & 경제 마스터";

const INITIAL_MESSAGES: Message[] = [{
  role: 'model',
  text: `안녕하세요! **${APP_TITLE}**에 오신 것을 환영합니다. 🏠\n\n지능형 문답 학습을 통해 부동산 거시경제, 미시경제, 그리고 복잡한 정책과 세금을 완벽하게 마스터해 보세요. **"도표로 그려줘"** 또는 **"그래프로 시각화해줘"**라고 요청하시면 실제 시각 자료를 생성해 드립니다.`
}];

const ANALYSIS_DOC_TYPES = [
  {
    id: 'registry',
    title: '등기부등본',
    desc: '권리관계의 핵심 서류',
    expected: '소유권 변동 히스토리, 을구 근저당권 현황, 압류/가처분 등 위험 요소 정밀 판독',
    icon: ShieldCheck,
    color: 'text-rose-600',
    bg: 'bg-rose-50',
    prompts: [
      '갑구 소유권 변동 내역과 을구 근저당 현황을 표로 정리해줘',
      '등기부상 선순위 채권액 합계를 계산하고 위험도를 분석해줘'
    ]
  },
  {
    id: 'building',
    title: '건축물대장',
    desc: '물건의 물리적·법적 상태',
    expected: '주용도(근린생활시설 여부), 면적 일치 확인, 위반건축물 표기 여부 및 이행강제금 리스크 분석',
    icon: Building2,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    prompts: [
      '주용도가 주거용인지 확인해주고 위반건축물 표기가 있는지 봐줘',
      '이 건물의 준공일과 층별 용도 구성을 요약해줘'
    ]
  },
  {
    id: 'contract',
    title: '매매/분양 계약서',
    desc: '거래의 법적 약속',
    expected: '특약사항 중 매수인에게 불리한 조항(독소조항) 검토, 대금 지급 일정 및 권리 의무 명확성 분석',
    icon: FileText,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    prompts: [
      '특약 사항 중에서 매수인에게 독소조항이 될 만한 문구가 있는지 검토해줘',
      '잔금 지급 일정과 소유권 이전 등기 의무 관계를 분석해줘'
    ]
  },
  {
    id: 'listing',
    title: '매물설명서/팜플렛',
    desc: '마케팅 자료의 진실성',
    expected: '제시된 수익률의 적정성 검토, 입지 가치 분석, 주변 시세 대비 가격 경쟁력 평가',
    icon: Search,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    prompts: [
      '제시된 예상 수익률 산출 근거가 타당한지 분석해줘',
      '분양가/매매가가 인근 실거래가 대비 적정한 수준인지 판단해줘'
    ]
  }
];

const CATEGORIZED_STARTERS = [
  {
    id: "macro_chat",
    category: "거시경제 (Macro)",
    icon: Globe,
    color: "text-blue-600",
    bg: "bg-blue-50",
    starters: [
      "한국은행 기준금리 추이와 부동산 가격 상관관계를 차트로 생성해줘",
      "미국 연준(Fed) 금리 인상 시나리오를 인포그래픽으로 시각화해줘",
      "현재 부동산 사이클의 흐름을 도표로 요약해줘"
    ]
  },
  {
    id: "micro_chat",
    category: "미시경제 (Micro)",
    icon: Coins,
    color: "text-purple-600",
    bg: "bg-purple-50",
    starters: [
      "전세가율 변동에 따른 매매가 영향도를 그래프로 그려줘",
      "지역별 입주 물량 현황을 한눈에 알 수 있게 시각화해줘",
      "갭투자 리스크 요인을 비교 도표로 생성해줘"
    ]
  },
  {
    id: "policy_chat",
    category: "정책 및 세금 (Policy)",
    icon: Gavel,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    starters: [
      "최근 부동산 규제 변화를 비교 차트로 생성해줘",
      "대출 규제(LTV/DSR) 적용 전후 한도 변화를 도표화해줘",
      "양도세 비과세 구간별 절세 혜택을 그래프로 보여줘"
    ]
  }
];

const SIMULATION_SCENARIOS = [
  {
    id: 'rate',
    title: "금리 변동 시나리오",
    desc: "기준금리 변동이 대출 상환 부담과 시장 가격에 미치는 나비효과",
    icon: TrendingUp,
    color: "text-rose-500",
    bg: "bg-rose-50",
    examples: ["기준금리 1.5%p 인상 시 가계부채 상환 부담 시각화 차트 생성", "금리 인하기 진입 시 수익형 부동산 수익률 추이 그래프"]
  },
  {
    id: 'tax',
    title: "세제 개편 시나리오",
    desc: "취득, 보유, 양도 단계별 세 부담 변화에 따른 투자 전략",
    icon: Calculator,
    color: "text-indigo-500",
    bg: "bg-indigo-50",
    examples: ["세제 개편에 따른 연간 보유세 절감액 비교 도표 생성", "취득세율 인하 시 다주택자 투자 수익률 변화 시각화"]
  },
  {
    id: 'supply',
    title: "공급 및 정비 시나리오",
    desc: "공인중개사와 투자자가 꼭 알아야 할 수급 및 재건축 이슈",
    icon: Building2,
    color: "text-emerald-500",
    bg: "bg-emerald-50",
    examples: ["공사비 상승에 따른 분양가 예측 추이 그래프 그려줘", "재건축 초과이익 환수제 완화 시 단지별 사업성 분석 도표"]
  },
  {
    id: 'macro',
    title: "거시경제 & 실물자산",
    desc: "환율, 유동성, 원자재 가격 등 거시 지표가 실물 자산인 부동산에 미치는 영향",
    icon: Globe,
    color: "text-amber-500",
    bg: "bg-amber-50",
    examples: ["고환율 및 인플레이션 시기 헤지 수단으로서의 부동산 가치 분석 도표 생성", "주식, 달러 등 주요 자산군과 부동산의 수익률 상관관계 시각화"]
  }
];

// --- Helpers ---
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

// --- Components ---

const AppGuideModal: React.FC<{ isOpen: boolean; onClose: () => void; theme: ThemeType }> = ({ isOpen, onClose, theme }) => {
  const isDark = theme === 'dark';
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl">
      <div className={`${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} rounded-[40px] shadow-2xl max-w-2xl w-full overflow-hidden animate-in zoom-in-95 duration-300 border`}>
        <div className="p-8 border-b border-slate-500/10 flex justify-between items-center bg-gradient-to-r from-indigo-600/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-2xl text-white shadow-lg"><BookOpen size={20} /></div>
            <h3 className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>EcoValue AI 이용 가이드</h3>
          </div>
          <button onClick={onClose} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
        </div>
        
        <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <section>
            <h4 className="text-indigo-500 font-black text-sm mb-3 flex items-center gap-2"><Sparkle size={16} /> 플랫폼 소개</h4>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              <strong>EcoValue AI</strong>는 복잡한 부동산 등기부, 건축물 대장 및 거시경제 지표를 정밀하게 판독하고 시각화하여, 투명하고 데이터 중심적인 부동산 가치 판단을 돕는 지능형 분석 플랫폼입니다.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-5 rounded-3xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <h5 className="font-black text-xs mb-2 flex items-center gap-2 text-rose-500"><FileSearch size={14} /> 문서 판독 엔진</h5>
              <p className="text-[11px] text-slate-500 leading-tight">등기부등본의 권리 분석 및 위반건축물 여부 등 서류상의 리스크를 AI가 즉시 판독합니다.</p>
            </div>
            <div className={`p-5 rounded-3xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
               <h5 className="font-black text-xs mb-2 flex items-center gap-2 text-indigo-500"><PieChart size={14} /> 경제 시각화</h5>
               <p className="text-[11px] text-slate-500 leading-tight">"도표로 그려줘" 명령어로 금리 추이, 수급 현황 등을 실시간 그래프로 시각화합니다.</p>
            </div>
          </section>

          <section>
            <h4 className="text-indigo-500 font-black text-sm mb-4 flex items-center gap-2"><MousePointer2 size={16} /> 사용 방법</h4>
            <ul className="space-y-3">
              {[
                { step: "문서 분석", desc: "분석 메뉴에서 서류 이미지를 업로드하고 AI 추천 질문을 클릭하세요." },
                { step: "시각화 요청", desc: "채팅창에 '서울 아파트 매매지수 차트로 보여줘'라고 입력해보세요." },
                { step: "실전 퀴즈", desc: "학습 매니저에서 수준별 퀴즈를 생성하여 마스터십을 달성하세요." },
                { step: "시뮬레이션", desc: "금리나 세제 개편이 시장에 미치는 영향을 시뮬레이션하세요." }
              ].map((item, i) => (
                <li key={i} className="flex gap-3">
                  <div className="bg-indigo-600/10 text-indigo-600 w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0">{i+1}</div>
                  <div className="text-xs">
                    <span className="font-black block mb-0.5">{item.step}</span>
                    <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="p-8 pt-0">
          <button onClick={onClose} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm shadow-xl hover:bg-indigo-700 transition-all">시작하기</button>
        </div>
      </div>
    </div>
  );
};

const MessageActions: React.FC<{ text: string; imageUrl?: string; isDark: boolean }> = ({ text, imageUrl, isDark }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownload = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EcoValue_Answer_${new Date().toISOString().slice(0, 19).replace(/[:]/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadImage = () => {
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `EcoValue_Viz_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-500/10">
      <button 
        onClick={handleCopy}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black transition-all ${
          isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
        }`}
      >
        {copied ? <CheckCircle2 size={12} className="text-emerald-500" /> : <Copy size={12} />}
        {copied ? '복사됨' : '복사'}
      </button>
      <button 
        onClick={handleDownload}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black transition-all ${
          isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
        }`}
      >
        <Download size={12} />
        저장
      </button>
      {imageUrl && (
        <button 
          onClick={handleDownloadImage}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black transition-all ${
            isDark ? 'bg-indigo-900/40 hover:bg-indigo-900/60 text-indigo-400' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'
          }`}
        >
          <ImageIcon size={12} />
          이미지 다운로드
        </button>
      )}
    </div>
  );
};

const SystemSettingsModal: React.FC<{ isOpen: boolean; onClose: () => void; theme: ThemeType }> = ({ isOpen, onClose, theme }) => {
  const [testState, setTestState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [hasPaidKey, setHasPaidKey] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    if (isOpen) checkKeyStatus();
  }, [isOpen]);

  const checkKeyStatus = async () => {
    try {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      setHasPaidKey(hasKey);
    } catch (e) {
      setHasPaidKey(false);
    }
  };

  if (!isOpen) return null;

  const handleOpenSelectKey = async () => {
    try {
      await (window as any).aistudio.openSelectKey();
      setHasPaidKey(true);
      setTestState('idle');
    } catch (e) { console.error(e); }
  };

  const handleTest = async () => {
    setTestState('loading');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Connectivity Check."
      });
      if (response.text) setTestState('success');
    } catch (e: any) { setTestState('error'); }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl">
      <div className={`${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'} rounded-[40px] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-300 border`}>
        <div className="p-8 border-b border-slate-500/10 flex justify-between items-center bg-gradient-to-r from-indigo-600/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-2xl text-white shadow-lg"><Settings size={20} /></div>
            <h3 className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>시스템 설정</h3>
          </div>
          <button onClick={onClose} className={`p-2 rounded-full ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X size={20} /></button>
        </div>
        
        <div className="p-8 space-y-8">
          <section>
            <div className="flex justify-between items-center mb-4">
               <h4 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>시각화 기능 활성화</h4>
               <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-[10px] text-indigo-500 font-black flex items-center gap-1 hover:underline"><ExternalLink size={10} /> 유료 결제 안내</a>
            </div>
            <div className={`p-6 rounded-3xl border ${hasPaidKey ? 'border-indigo-500/30 bg-indigo-500/5' : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200')}`}>
               <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${hasPaidKey ? 'bg-indigo-600 text-white' : (isDark ? 'bg-slate-700 text-slate-500' : 'bg-white shadow-sm text-slate-400')}`}>
                      <ImageIcon size={24} />
                    </div>
                    <div>
                      <p className="text-sm font-black">시각화 엔진 상태</p>
                      <p className="text-[10px] text-slate-500 font-medium">실제 도표 및 그래프 생성 {hasPaidKey ? '활성화됨' : '필요'}</p>
                    </div>
                  </div>
                  <button onClick={handleOpenSelectKey} className={`w-full py-3 rounded-xl font-black text-xs shadow-lg transition-all ${hasPaidKey ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                    {hasPaidKey ? 'API 키 관리' : '유료 API 키 설정 (도표 생성 필수)'}
                  </button>
               </div>
            </div>
          </section>

          <section>
            <h4 className={`text-xs font-black mb-4 uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>엔진 진단</h4>
            <div className={`p-6 rounded-3xl border flex items-center justify-between ${testState === 'success' ? 'bg-emerald-500/10 border-emerald-500/20' : testState === 'error' ? 'bg-rose-500/10 border-rose-500/20' : (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200')}`}>
               <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${testState === 'success' ? 'bg-emerald-500 text-white' : testState === 'error' ? 'bg-rose-500 text-white' : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-white shadow-sm text-slate-400')}`}>
                    {testState === 'loading' ? <Loader2 size={24} className="animate-spin" /> : <Wifi size={24} />}
                  </div>
                  <div>
                    <p className="text-sm font-black">Gemini Intelligence</p>
                    <p className="text-[10px] text-slate-500 font-medium">상태: {testState === 'idle' ? '대기' : testState === 'loading' ? '확인 중' : testState === 'success' ? '정상' : '오류'}</p>
                  </div>
               </div>
               <button onClick={handleTest} disabled={testState === 'loading'} className="px-5 py-2.5 bg-indigo-600 text-white text-xs font-black rounded-xl shadow-md hover:bg-indigo-700 transition-all">진단</button>
            </div>
          </section>
        </div>

        <div className="p-8 pt-0">
          <button onClick={onClose} className="w-full py-4 bg-slate-800 dark:bg-slate-700 text-white rounded-2xl font-black text-sm shadow-xl transition-all">설정 완료</button>
        </div>
      </div>
    </div>
  );
};

const QuizView: React.FC<{ questions: QuizQuestion[]; onComplete: (score: number, total: number) => void; theme: ThemeType }> = ({ questions, onComplete, theme }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const isDark = theme === 'dark';

  const q = questions[currentIdx];

  const handleNext = () => {
    const isCorrect = selected === q.correctAnswer;
    const newScore = isCorrect ? score + 1 : score;
    if (currentIdx === questions.length - 1) onComplete(newScore, questions.length);
    else {
      setScore(newScore);
      setCurrentIdx(currentIdx + 1);
      setSelected(null);
      setIsAnswered(false);
    }
  };

  return (
    <div className={`p-6 rounded-3xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} shadow-lg my-4 animate-in zoom-in-95 duration-300`}>
      <div className="flex justify-between items-center mb-4">
        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">ECO-QUIZ ({currentIdx + 1}/{questions.length})</span>
      </div>
      <h5 className={`text-lg font-black mb-6 ${isDark ? 'text-white' : 'text-slate-900'} leading-tight`}>{q.question}</h5>
      <div className="space-y-3">
        {q.options.map((opt, i) => (
          <button key={i} disabled={isAnswered} onClick={() => setSelected(i)}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between ${
              selected === i 
                ? (isAnswered ? (i === q.correctAnswer ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10') : 'border-indigo-600 bg-indigo-600/10')
                : (isAnswered && i === q.correctAnswer ? 'border-emerald-500 bg-emerald-500/10' : (isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50'))
            }`}
          >
            <span className={`text-sm font-bold ${selected === i ? 'text-indigo-500' : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>{opt}</span>
          </button>
        ))}
      </div>
      {isAnswered ? (
        <div className="mt-6 animate-in slide-in-from-top-2">
          <div className={`p-4 rounded-xl mb-4 text-xs leading-relaxed font-medium ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-indigo-50 text-indigo-900'}`}>{q.explanation}</div>
          <button onClick={handleNext} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg">다음으로</button>
        </div>
      ) : (
        <button disabled={selected === null} onClick={() => setIsAnswered(true)} className="w-full mt-6 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg disabled:opacity-30">정답 확인</button>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeView, setActiveView] = useState<ViewType>('chat');
  const [theme, setTheme] = useState<ThemeType>('light');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isSystemModalOpen, setIsSystemModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  const [aiRecLoading, setAiRecLoading] = useState(false);
  const [activeAiRecId, setActiveAiRecId] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<Record<string, string[]>>({});
  const [analysisAiRecommendations, setAnalysisAiRecommendations] = useState<Record<string, string[]>>({});
  const [curriculumAiRecommendations, setCurriculumAiRecommendations] = useState<Record<string, string[]>>({});

  const [userStats, setUserStats] = useState<UserStats>({
    points: 0, level: '입문 튜티', completedQuizzes: 0, correctAnswers: 0, totalQuestions: 0,
    progress: { intro: 0, intermediate: 0, advanced: 0 }
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === 'dark';

  useEffect(() => { if (messages.length === 0) setMessages(INITIAL_MESSAGES); }, []);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, isLoading, activeView]);

  const prefillInput = (text: string) => {
    setInput(text);
    setActiveView('chat');
    setTimeout(() => {
        chatInputRef.current?.focus();
    }, 150);
  };

  const handleAiRecommend = async (scenarioId: string, title: string) => {
    setAiRecLoading(true);
    setActiveAiRecId(scenarioId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `부동산 경제 전문가로서, "${title}" 분야와 관련된 구체적인 시각화 학습용 질문 3개를 JSON 배열 형식으로 추천해줘.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      });
      const recs = JSON.parse(response.text);
      setAiRecommendations(prev => ({ ...prev, [scenarioId]: recs }));
    } catch (e) { console.error(e); } finally { setAiRecLoading(false); }
  };

  const handleAnalysisAiRec = async (docId: string, title: string) => {
    setAiRecLoading(true);
    setActiveAiRecId(docId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `부동산 서류 분석 전문가로서, "${title}" 문서를 업로드했을 때 사용자가 물어볼 수 있는 고차원적인 분석 질문 3개를 JSON 배열 형식으로 추천해줘.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      });
      const recs = JSON.parse(response.text);
      setAnalysisAiRecommendations(prev => ({ ...prev, [docId]: recs }));
    } catch (e) { console.error(e); } finally { setAiRecLoading(false); }
  };

  const handleCurriculumAiRec = async (courseId: string, title: string) => {
    setAiRecLoading(true);
    setActiveAiRecId(courseId);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `부동산 경제 튜터로서, "${title}" 과정의 핵심 키워드를 기반으로 사용자가 심도 있게 학습할 수 있는 퀴즈 주제 3개를 JSON 배열 형식으로 추천해줘.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      });
      const recs = JSON.parse(response.text);
      setCurriculumAiRecommendations(prev => ({ ...prev, [courseId]: recs }));
    } catch (e) { console.error(e); } finally { setAiRecLoading(false); }
  };

  const handleSend = async (overrideText?: string) => {
    const query = overrideText || input;
    if (!query.trim() && !pendingFile) return;
    if (isLoading) return;

    setActiveView('chat');
    const userMsg: Message = { role: 'user', text: query || (pendingFile ? `${pendingFile.name} 분석` : '') };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const needsVisualization = /도표|그래프|시각화|차트|그려줘|인포그래픽/i.test(query);
      
      let imageUrl: string | undefined;
      let textExplanation: string = "";

      if (needsVisualization) {
        const imgResponse = await ai.models.generateContent({
          model: 'gemini-3-pro-image-preview',
          contents: {
            parts: [{ text: `부동산 경제 데이터 시각화 전문가로서 다음 요청에 대한 '실제 도표 또는 그래프 이미지'를 생성해줘: ${query}. 한국어 라벨 필수.` }]
          },
          config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } }
        });

        for (const part of imgResponse.candidates[0].content.parts) {
          if (part.inlineData) imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          else if (part.text) textExplanation += part.text;
        }
      }

      const currentParts: any[] = [{ text: query }];
      if (pendingFile) {
        const b64 = await fileToBase64(pendingFile);
        currentParts.push({ inlineData: { data: b64, mimeType: pendingFile.type } });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: { parts: currentParts },
        config: {
          systemInstruction: "당신은 부동산 경제 전문 튜터 'EcoValue AI'입니다. 전문적이고 데이터 기반으로 답변하세요. 도표 요청 시 텍스트 코드를 출력하지 말고 이미지 생성을 대기하세요. 퀴즈 요청 시 ```quiz-data 블록 안에 JSON으로 응답하세요.",
          tools: [{ googleSearch: {} }]
        }
      });

      const responseText = response.text || "응답을 받지 못했습니다.";
      const qMatch = responseText.match(/```quiz-data\s*([\s\S]*?)\s*```/);
      let finalText = responseText;
      let quizData: QuizQuestion[] | undefined;
      
      if (qMatch) {
        try { 
          quizData = JSON.parse(qMatch[1]); 
          finalText = responseText.replace(qMatch[0], "\n\n**[맞춤형 실전 퀴즈가 도착했습니다!]**"); 
        } catch(e) {}
      }

      setMessages(prev => [...prev, { 
        role: 'model', 
        text: (textExplanation ? textExplanation + "\n\n" : "") + finalText, 
        imageUrl,
        quizData, 
        quizContext: query.includes('핵심 퀴즈') ? query.match(/(입문|중급|고급)/)?.[0] === '입문' ? 'intro' : query.match(/(입문|중급|고급)/)?.[0] === '중급' ? 'intermediate' : 'advanced' : undefined,
        groundingSources: response.candidates?.[0]?.groundingMetadata?.groundingChunks?.filter(c => c.web).map(c => ({ title: c.web!.title || '출처', uri: c.web!.uri })) 
      }]);

      setUserStats(prev => ({
        ...prev,
        points: prev.points + 10,
        level: (prev.points + 10 > 1000) ? '부동산 마스터' : (prev.points + 10 > 500) ? '중급 전문가' : (prev.points + 10 > 200) ? '성장하는 튜티' : '입문 튜티'
      }));
      setPendingFile(null);
    } catch (e: any) {
      setMessages(prev => [...prev, { role: 'model', text: "엔진 연결 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." }]);
    } finally { setIsLoading(false); }
  };

  const updateQuizStats = (score: number, total: number, quizContext?: string) => {
    setUserStats(prev => {
      const newProgress = { ...prev.progress };
      if (quizContext === 'intro') newProgress.intro = Math.min(100, newProgress.intro + 20);
      else if (quizContext === 'intermediate') newProgress.intermediate = Math.min(100, newProgress.intermediate + 20);
      else if (quizContext === 'advanced') newProgress.advanced = Math.min(100, newProgress.advanced + 20);
      
      return {
        ...prev,
        points: prev.points + score * 50,
        completedQuizzes: prev.completedQuizzes + 1,
        correctAnswers: prev.correctAnswers + score,
        totalQuestions: prev.totalQuestions + total,
        progress: newProgress
      };
    });
    handleSend(`방금 ${quizContext || '학습'} 퀴즈에서 ${total}문제 중 ${score}문제를 맞췄어. 내 성과를 분석해주고 취약점을 보완할 키워드를 추천해줘.`);
  };

  return (
    <div className={`flex h-screen ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans transition-all w-full overflow-hidden`}>
      <SystemSettingsModal isOpen={isSystemModalOpen} onClose={() => setIsSystemModalOpen(false)} theme={theme} />
      <AppGuideModal isOpen={isGuideModalOpen} onClose={() => setIsGuideModalOpen(false)} theme={theme} />
      <input type="file" ref={fileInputRef} onChange={(e) => setPendingFile(e.target.files?.[0] || null)} className="hidden" accept="image/*,application/pdf" />

      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white p-6 shrink-0 shadow-2xl transition-all">
        <div className="flex items-center gap-2 mb-10">
          <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20"><Building2 size={24} /></div>
          <h1 className="text-xl font-bold italic">EcoValue AI</h1>
        </div>
        <nav className="flex-1 space-y-2">
          {[
            { id: 'chat', label: '지능형 문답', icon: BrainCircuit },
            { id: 'dashboard', label: '학습 매니저', icon: LayoutDashboard },
            { id: 'simulation', label: '시뮬레이터', icon: Activity },
            { id: 'analysis', label: '문서 분석', icon: FileSearch }
          ].map(n => (
            <button key={n.id} onClick={() => setActiveView(n.id as ViewType)} className={`flex items-center gap-3 w-full p-4 rounded-2xl font-black transition-all text-sm ${activeView === n.id ? 'bg-indigo-600 shadow-xl scale-105' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
              <n.icon size={18} /> {n.label}
            </button>
          ))}
        </nav>
        
        <div className="mt-auto space-y-4">
           <button onClick={() => setIsSystemModalOpen(true)} className="w-full flex items-center gap-3 p-4 bg-slate-800/50 hover:bg-slate-800 rounded-2xl transition-all border border-slate-700/50 group">
              <Settings size={18} className="text-indigo-400 group-hover:rotate-45 transition-transform duration-500" />
              <span className="text-xs font-black text-slate-300">시스템 설정</span>
           </button>
           <div className="p-4 bg-red-600 rounded-2xl text-[10px] text-center font-black text-white uppercase tracking-widest shadow-lg shadow-red-900/20 border border-red-500 flex flex-col items-center gap-1">
             <span className="opacity-80">PRODUCED BY</span>
             <span className="text-sm">도시아재(신화부동산)</span>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className={`h-16 border-b ${isDark ? 'border-slate-800 bg-slate-950/80' : 'border-slate-200 bg-white/80'} backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-10`}>
          <div className="flex items-center gap-4">
             <h2 className={`text-lg font-black capitalize flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeView} Mode</h2>
          </div>
          <div className="flex items-center gap-3">
             <button onClick={() => setIsGuideModalOpen(true)} className={`p-2.5 rounded-2xl flex items-center gap-2 text-xs font-black transition-all ${isDark ? 'bg-indigo-900/40 text-indigo-300 hover:bg-indigo-900' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 shadow-sm'}`}>
                <HelpCircle size={18} /> <span className="hidden sm:inline">플랫폼 가이드</span>
             </button>
             <button onClick={() => setTheme(isDark ? 'light' : 'dark')} className={`p-2.5 rounded-2xl transition-all ${isDark ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-600 shadow-sm'}`}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
             <div className="flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-2xl border bg-amber-500/10 border-amber-500/20 text-amber-500 shadow-sm"><Star size={14} fill="currentColor" /> {userStats.points} pts</div>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-transparent">
          {activeView === 'chat' && (
            <div className="max-w-5xl mx-auto pb-32 space-y-10 animate-in fade-in duration-500">
              {messages.length <= 1 && (
                <div className="text-center py-12">
                   <div className="inline-flex p-5 rounded-3xl mb-6 bg-indigo-500/10 text-indigo-500 shadow-inner"><Sparkle size={48} /></div>
                   <h3 className={`text-3xl font-black mb-10 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>지능형 부동산 가치 판독 AI<br/>데이터를 실제 도표로 확인하세요.</h3>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {CATEGORIZED_STARTERS.map((cat, i) => (
                        <div key={i} className={`p-6 rounded-[32px] border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} text-left shadow-sm flex flex-col`}>
                          <div className="flex items-center gap-2 mb-6">
                            <cat.icon size={16} className={cat.color} />
                            <span className={`text-xs font-black ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{cat.category}</span>
                          </div>
                          <div className="space-y-2 mb-6 flex-1">
                            {cat.starters.map((s, j) => (
                              <button key={j} onClick={() => prefillInput(s)} className={`w-full text-left p-3.5 rounded-xl text-[11px] font-bold border transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-indigo-50'} line-clamp-2`}>{s}</button>
                            ))}
                          </div>
                          <button onClick={() => handleAiRecommend(cat.id, cat.category)} className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-black text-[10px] flex items-center justify-center gap-2 shadow-lg">
                            {aiRecLoading && activeAiRecId === cat.id ? <Loader2 size={12} className="animate-spin" /> : <ImageIcon size={12} />} 시각화 질문 추천
                          </button>
                        </div>
                      ))}
                   </div>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                   <div className={`max-w-[85%] px-6 py-5 rounded-[32px] shadow-sm ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : (isDark ? 'bg-slate-900 border-slate-800 text-slate-200 rounded-tl-none' : 'bg-white border-slate-200 text-slate-900 rounded-tl-none')}`}>
                      {m.imageUrl && (
                        <div className="mb-6 rounded-[32px] overflow-hidden border border-slate-500/10 shadow-2xl bg-white p-2">
                           <img src={m.imageUrl} alt="AI 생성 시각 자료" className="w-full object-contain rounded-[24px]" />
                        </div>
                      )}
                      <div className="prose prose-sm dark:prose-invert max-w-none font-medium leading-relaxed"><ReactMarkdown>{m.text}</ReactMarkdown></div>
                      {m.role === 'model' && <MessageActions text={m.text} imageUrl={m.imageUrl} isDark={isDark} />}
                      {m.quizData && <QuizView questions={m.quizData} onComplete={(s, t) => updateQuizStats(s, t, m.quizContext)} theme={theme} />}
                   </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'dashboard' && (
            <div className="max-w-6xl mx-auto pb-32 animate-in fade-in duration-500">
               {/* Stats Overview */}
               <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                  <div className={`p-8 rounded-[32px] border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm group hover:scale-[1.02] transition-all`}>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="bg-amber-100 text-amber-600 p-2.5 rounded-2xl"><Star size={20} fill="currentColor" /></div>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>학습 포인트</p>
                    </div>
                    <h4 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{userStats.points} <span className="text-sm text-slate-400">pts</span></h4>
                  </div>
                  <div className={`p-8 rounded-[32px] border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm group hover:scale-[1.02] transition-all`}>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="bg-indigo-100 text-indigo-600 p-2.5 rounded-2xl"><Target size={20} /></div>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>현재 등급</p>
                    </div>
                    <h4 className="text-2xl font-black text-indigo-600">{userStats.level}</h4>
                  </div>
                  <div className={`p-8 rounded-[32px] border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm group hover:scale-[1.02] transition-all`}>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="bg-rose-100 text-rose-600 p-2.5 rounded-2xl"><BookCheck size={20} /></div>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>완료한 퀴즈</p>
                    </div>
                    <h4 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{userStats.completedQuizzes} <span className="text-sm text-slate-400">회</span></h4>
                  </div>
                  <div className={`p-8 rounded-[32px] border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm group hover:scale-[1.02] transition-all`}>
                    <div className="flex items-center gap-3 mb-4">
                       <div className="bg-emerald-100 text-emerald-600 p-2.5 rounded-2xl"><CheckCircle2 size={20} /></div>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>정답률</p>
                    </div>
                    <h4 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{userStats.totalQuestions > 0 ? Math.round((userStats.correctAnswers / userStats.totalQuestions) * 100) : 0} <span className="text-sm text-slate-400">%</span></h4>
                  </div>
               </div>

               {/* Curriculum Section */}
               <div className={`p-10 rounded-[48px] border mb-12 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-10">
                    <h4 className={`text-2xl font-black flex items-center gap-3 ${isDark ? 'text-white' : 'text-slate-900'}`}><Trophy className="text-amber-500" /> 커리큘럼 퀴즈 팩</h4>
                    <span className="text-[10px] font-black text-slate-400 border px-3 py-1 rounded-full border-slate-500/10">AI 기반 5문항 자동 생성</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                      { id: 'intro', title: '입문: 핵심 개념', desc: 'LTV, DSR, 기준금리 등 필수 용어 마스터', color: 'bg-blue-500', icon: GraduationCap },
                      { id: 'intermediate', title: '중급: 시장 분석', desc: '수급 사이클과 금리 변동 시나리오 대응', color: 'bg-purple-500', icon: TrendingUp },
                      { id: 'advanced', title: '고급: 실전 투자', desc: '절세 전략 및 정비사업 수익성 정밀 분석', color: 'bg-amber-600', icon: Trophy }
                    ].map((course, idx) => (
                      <div key={idx} className={`group p-8 rounded-[40px] border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} hover:border-indigo-500/50 transition-all flex flex-col`}>
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-white shadow-xl ${course.color} group-hover:scale-110 transition-transform`}><course.icon size={28} /></div>
                        <h5 className={`text-xl font-black mb-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>{course.title}</h5>
                        <p className={`text-sm mb-8 font-medium flex-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{course.desc}</p>
                        
                        {/* Course Recommendations */}
                        <div className="space-y-2 mb-6">
                           {curriculumAiRecommendations[course.id]?.map((rec, j) => (
                              <button key={j} onClick={() => prefillInput(`부동산 경제 "${course.title}" 과정 중 "${rec}" 주제에 대한 실전 핵심 퀴즈 5문제를 생성해줘.`)} className={`w-full p-3 text-left rounded-xl text-[10px] font-bold border transition-all flex justify-between items-center group/rec animate-in slide-in-from-top-1 ${isDark ? 'border-indigo-500/20 bg-indigo-500/5 text-slate-300' : 'border-indigo-100 bg-indigo-50/50 text-slate-600'}`}>
                                <span className="line-clamp-1">{rec}</span> <Sparkle size={10} className="text-indigo-500" />
                              </button>
                           ))}
                        </div>

                        <div className="flex flex-col gap-3 mt-auto">
                          <button onClick={() => handleCurriculumAiRec(course.id, course.title)} className="w-full py-3 rounded-xl border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-black text-[10px] flex items-center justify-center gap-2 hover:bg-indigo-500/10 transition-all">
                             {aiRecLoading && activeAiRecId === course.id ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />} AI 맞춤 주제 추천
                          </button>
                          <button onClick={() => prefillInput(`부동산 경제 "${course.title}" 과정(${course.desc})에 대한 실전 핵심 퀴즈 5문제를 생성해줘.`)} className="w-full py-4 bg-indigo-600 text-white rounded-[20px] text-sm font-black shadow-lg hover:bg-indigo-700 hover:scale-[1.03] transition-all flex items-center justify-center gap-2">
                            <Zap size={16} fill="currentColor" /> 퀴즈 요청하기 (5문항)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>

               {/* Progress Section */}
               <div className={`p-10 rounded-[48px] border shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <h4 className={`text-2xl font-black mb-10 flex items-center gap-3 ${isDark ? 'text-white' : 'text-slate-900'}`}><Zap className="text-indigo-500" /> 마스터십 진도 현황</h4>
                  <div className="space-y-10">
                    {[
                      { label: '입문 과정 마스터', val: userStats.progress.intro, color: 'bg-blue-500' },
                      { label: '중급 과정 마스터', val: userStats.progress.intermediate, color: 'bg-purple-500' },
                      { label: '고급 과정 마스터', val: userStats.progress.advanced, color: 'bg-amber-500' }
                    ].map((lv, idx) => (
                      <div key={idx}>
                         <div className="flex justify-between items-end mb-3">
                           <div>
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">STAGES {idx + 1}</p>
                             <h5 className={`text-sm font-black ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>{lv.label}</h5>
                           </div>
                           <span className="text-lg font-black text-indigo-500">{lv.val}%</span>
                         </div>
                         <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-500/10">
                           <div className={`h-full ${lv.color} rounded-full transition-all duration-1000 relative`} style={{ width: `${lv.val}%` }}>
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20 animate-pulse"></div>
                           </div>
                         </div>
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          )}

          {activeView === 'simulation' && (
            <div className="max-w-6xl mx-auto pb-32 animate-in fade-in duration-500">
               <h3 className={`text-2xl font-black mb-8 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}><Activity className="text-rose-500" /> 시각화 시뮬레이터</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {SIMULATION_SCENARIOS.map(s => (
                    <div key={s.id} className={`p-8 rounded-[40px] border flex flex-col ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm relative overflow-hidden group`}>
                       <div className="flex items-center gap-4 mb-6">
                         <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${s.bg} ${s.color} group-hover:scale-110 transition-transform`}><s.icon size={28} /></div>
                         <h4 className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{s.title}</h4>
                       </div>
                       <p className={`text-sm mb-8 font-medium leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{s.desc}</p>
                       <div className="space-y-3 mb-8 flex-1">
                          {s.examples.map((ex, j) => (
                            <button key={j} onClick={() => prefillInput(ex)} className={`w-full p-4 text-left rounded-2xl text-xs font-bold border transition-all flex justify-between items-center group/btn ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-indigo-50'}`}>
                              <span className="line-clamp-1">{ex}</span> <PieChart size={14} className="text-indigo-500 shrink-0 group-hover/btn:scale-125 transition-transform" />
                            </button>
                          ))}
                          {aiRecommendations[s.id]?.map((rec, j) => (
                             <button key={`ai-${j}`} onClick={() => prefillInput(rec)} className={`w-full p-4 text-left rounded-2xl text-xs font-bold border transition-all flex justify-between items-center group/ai animate-in slide-in-from-top-2 ${isDark ? 'border-indigo-500/20 bg-indigo-500/5 text-slate-300' : 'border-indigo-100 bg-indigo-50/50 text-indigo-600'}`}>
                                <span className="line-clamp-1">{rec}</span> <Sparkle size={14} className="text-indigo-500 shrink-0 group-hover/ai:rotate-12 transition-transform" />
                             </button>
                          ))}
                       </div>
                       <button onClick={() => handleAiRecommend(s.id, s.title)} disabled={aiRecLoading && activeAiRecId === s.id} className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-xs shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                          {aiRecLoading && activeAiRecId === s.id ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />} 실시간 데이터 도표 생성
                       </button>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {activeView === 'analysis' && (
            <div className="max-w-6xl mx-auto pb-32 animate-in fade-in duration-500">
              <div className="text-center mb-12">
                <h3 className={`text-4xl font-black mb-4 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>부동산 문서 정밀 판독</h3>
                <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>서류의 행간을 읽어 위험을 사전에 차단하고 권리관계를 완벽히 파악하세요.</p>
              </div>

              {/* Upload Area */}
              <div 
                onClick={() => fileInputRef.current?.click()} 
                className={`group h-72 rounded-[48px] border-4 border-dashed mb-16 flex flex-col items-center justify-center transition-all cursor-pointer relative overflow-hidden ${
                  pendingFile 
                    ? 'border-indigo-500 bg-indigo-500/5' 
                    : (isDark ? 'border-slate-800 bg-slate-900/50 hover:border-indigo-600 hover:bg-slate-900' : 'border-slate-200 bg-white hover:border-indigo-400')
                }`}
              >
                {pendingFile ? (
                  <div className="text-indigo-500 font-black flex flex-col items-center animate-in zoom-in-95">
                    <div className="w-20 h-20 bg-indigo-600 text-white rounded-[28px] flex items-center justify-center shadow-2xl mb-6 shadow-indigo-500/30">
                      <CheckCircle2 size={40} />
                    </div>
                    <span className="text-lg mb-1">{pendingFile.name}</span>
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">분석 준비 완료 - 질문을 선택하거나 입력하세요</span>
                  </div>
                ) : (
                  <div className="text-slate-400 font-bold flex flex-col items-center group-hover:scale-105 transition-transform duration-500">
                    <div className={`w-20 h-20 rounded-[28px] flex items-center justify-center mb-6 ${isDark ? 'bg-slate-800' : 'bg-slate-50'} group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm`}>
                      <Upload size={40} />
                    </div>
                    <p className={`text-lg ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>분석할 문서를 업로드하세요</p>
                    <p className="text-xs mt-2 opacity-60">이미지(PNG, JPG) 또는 PDF 지원</p>
                  </div>
                )}
              </div>

              {/* Documentation Guide with AI Recommendations */}
              <div className="space-y-12">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-slate-800 p-2 rounded-xl text-white shadow-lg"><BookCheck size={20} /></div>
                  <h4 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>분석 가이드 및 추천 질문</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {ANALYSIS_DOC_TYPES.map(doc => (
                    <div key={doc.id} className={`p-8 rounded-[48px] border transition-all ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm flex flex-col group`}>
                      <div className="flex items-center gap-4 mb-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${doc.bg} ${doc.color} group-hover:rotate-12 transition-transform`}><doc.icon size={28} /></div>
                        <div>
                          <h5 className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>{doc.title}</h5>
                          <p className="text-xs text-slate-400 font-bold">{doc.desc}</p>
                        </div>
                      </div>
                      <div className={`p-5 rounded-3xl mb-8 text-xs leading-relaxed font-medium ${isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-600'}`}>
                        <div className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                          <span><strong className="text-indigo-500">판독 핵심:</strong> {doc.expected}</span>
                        </div>
                      </div>
                      
                      <div className="space-y-3 mb-8 flex-1">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><ArrowUpRight size={10} /> 고정 추천 질문</p>
                        {doc.prompts.map((p, idx) => (
                          <button key={idx} onClick={() => prefillInput(p)} className={`w-full text-left p-4 rounded-2xl border transition-all text-[11px] font-bold flex justify-between items-center group/btn ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-indigo-500' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-400'}`}>
                             <span className="line-clamp-1">{p}</span> <ChevronRight size={12} className="text-slate-300 group-hover/btn:text-indigo-500 group-hover/btn:translate-x-1 transition-all" />
                          </button>
                        ))}

                        {/* AI Dynamic Recommendations for Analysis */}
                        {analysisAiRecommendations[doc.id]?.map((rec, j) => (
                          <button key={`ai-an-${j}`} onClick={() => prefillInput(rec)} className={`w-full text-left p-4 rounded-2xl border transition-all text-[11px] font-bold flex justify-between items-center group/ai animate-in slide-in-from-top-2 ${isDark ? 'border-indigo-500/20 bg-indigo-500/5 text-slate-300' : 'border-indigo-100 bg-indigo-50/50 text-indigo-600'}`}>
                            <span className="line-clamp-1">{rec}</span> <Sparkle size={12} className="text-indigo-500 group-hover/ai:rotate-12 transition-all" />
                          </button>
                        ))}
                      </div>

                      <button 
                        onClick={() => handleAnalysisAiRec(doc.id, doc.title)} 
                        disabled={aiRecLoading && activeAiRecId === doc.id}
                        className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-xs shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {aiRecLoading && activeAiRecId === doc.id ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} AI 맞춤 분석 질문 추천
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className={`absolute bottom-0 left-0 right-0 p-6 ${isDark ? 'bg-gradient-to-t from-slate-950 via-slate-950 to-transparent' : 'bg-gradient-to-t from-slate-50 via-slate-50 to-transparent'}`}>
          <div className="max-w-3xl mx-auto flex items-center gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-[32px] shadow-2xl border border-slate-200 dark:border-slate-800 backdrop-blur-md">
            <button onClick={() => fileInputRef.current?.click()} className={`p-4 rounded-2xl transition-all ${pendingFile ? 'text-indigo-600 bg-indigo-50 shadow-inner' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}><Paperclip size={20} /></button>
            <input 
              ref={chatInputRef}
              value={input} 
              onChange={e => setInput(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleSend()} 
              placeholder={activeView === 'analysis' ? "문서를 첨부한 후 분석할 내용을 질문하세요." : "도표나 그래프가 필요하면 '차트로 그려줘'라고 말해보세요!"} 
              className={`flex-1 bg-transparent border-none focus:ring-0 text-sm font-bold ${isDark ? 'text-white placeholder:text-slate-600' : 'text-slate-900 placeholder:text-slate-400'}`} 
            />
            <button onClick={() => handleSend()} disabled={isLoading} className="p-4 bg-indigo-600 text-white rounded-2xl shadow-xl hover:bg-indigo-700 disabled:opacity-30 transition-all flex items-center justify-center">
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; }
      `}</style>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) createRoot(rootElement).render(<App />);
