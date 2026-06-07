/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Sparkles, Gift, Check, Clock, Volume2, VolumeX,
  Mail, MailOpen, GraduationCap, Calendar, Zap, AlertCircle
} from 'lucide-react';

// Light-weight custom Web Audio API Synthesizer to provide high-quality interactive sound effects without external packages.
class SimpleSynthesizer {
  private ctx: AudioContext | null = null;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playNote(frequency: number, startTime: number, duration: number) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.12, startTime + 0.03); // sweet sound attack
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration); // smooth release

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch (e) {
      console.warn("Fallback playNote audio error:", e);
    }
  }

  playSparkle() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavenly sparkling chord: C5 -> E5 -> G5 -> C6
    this.playNote(523.25, now, 0.4);
    this.playNote(659.25, now + 0.08, 0.4);
    this.playNote(783.99, now + 0.16, 0.4);
    this.playNote(1046.50, now + 0.24, 0.7);
  }

  playChime() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Harmonic sweet chime: F5 -> A5
    this.playNote(698.46, now, 0.4);
    this.playNote(880.00, now + 0.12, 0.6);
  }
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  type: 'petal' | 'clover' | 'heart';
  rotation: number;
  rotationSpeed: number;
  color: string;
  alpha: number;
  decay?: number;
}

// Data definitions for the lucky charms box
interface Charm {
  icon: string;
  title: string;
  desc: string;
  colorClass: string;
}

const CHARMS_DATA: Charm[] = [
  { 
    icon: "📐", 
    title: "Bùa May Mắn Toán Học", 
    desc: "Chúc em giải hàm số mượt mà, tư duy hình học không gian siêu đỉnh, khoanh trắc nghiệm câu nào đúng ngay câu đó nhé! Đề thi Toán sẽ phải chào thua trước tư duy cực bén của em!",
    colorClass: "from-pink-500 to-purple-500"
  },
  { 
    icon: "⚛️", 
    title: "Bùa Vật Lý Thần Kỳ", 
    desc: "Chúc em nhớ hết mọi công thức sóng cơ, dòng điện xoay chiều và vật lý hạt nhân. Đọc đề đến đâu công thức tự hiện ra đến đó, làm bài nhanh và chuẩn xác như vận tốc ánh sáng nhé em!",
    colorClass: "from-indigo-500 to-cyan-500"
  },
  { 
    icon: "🔤", 
    title: "Khế Ước Tiếng Anh Tuyệt Đối", 
    desc: "Từ vựng ngập tràn trong đầu, đọc hiểu nhanh như chớp, phát âm trọng âm làm siêu chuẩn. Chúc em chinh phục trọn vẹn điểm số môn Tiếng Anh một cách dễ dàng nha!",
    colorClass: "from-amber-500 to-pink-500"
  },
  { 
    icon: "✍️", 
    title: "Bùa Ngữ Văn Bay Bổng", 
    desc: "Chúc em viết bài Văn dạt dào cảm xúc, lập luận sắc bén sâu sắc, chữ viết đều tăm tắp khiến thầy cô chấm thi mê mẩn. Đề thi chắc chắn sẽ trúng ngay tác phẩm tủ của em nha!",
    colorClass: "from-purple-500 to-rose-500"
  }
];

export default function App() {
  const synthRef = useRef<SimpleSynthesizer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // States
  const [isMuted, setIsMuted] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);
  const [currentCharm, setCurrentCharm] = useState<Charm | null>(null);
  const [cheerCount, setCheerCount] = useState(2026);
  const [modalData, setModalData] = useState<{ title: string; desc: string } | null>(null);
  const [countdown, setCountdown] = useState({
    days: "00",
    hours: "00",
    minutes: "00",
    seconds: "00"
  });

  // Keep track of heart bursts inside active particles list
  const particlesRef = useRef<Particle[]>([]);

  // Sound triggering safely guarded
  const playSound = (type: 'sparkle' | 'chime') => {
    if (isMuted) return;
    if (!synthRef.current) {
      synthRef.current = new SimpleSynthesizer();
    }
    if (type === 'sparkle') {
      synthRef.current.playSparkle();
    } else {
      synthRef.current.playChime();
    }
  };

  // Setup sound on click interaction initiation
  const handleToggleMute = () => {
    if (!synthRef.current) {
      synthRef.current = new SimpleSynthesizer();
    }
    synthRef.current.init();
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (!nextMute) {
      synthRef.current.playChime();
    }
  };

  // Launch a sparkling heart burst centered on user's request
  const triggerHeartBurst = () => {
    playSound('sparkle');
    const width = window.innerWidth;
    const height = window.innerHeight;
    const burstX = width / 2;
    const burstY = height * 0.7;

    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 3;
      const heartParticle: Particle = {
        x: burstX,
        y: burstY,
        size: Math.random() * 10 + 6,
        speedY: Math.sin(angle) * speed - 1.5,
        speedX: Math.cos(angle) * speed,
        type: 'heart',
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 4 - 2,
        color: Math.random() > 0.5 ? '#f43f5e' : '#a855f7', // beautiful rose and purple blend
        alpha: 1,
        decay: Math.random() * 0.015 + 0.01
      };
      particlesRef.current.push(heartParticle);
    }
    setCheerCount(prev => prev + 1);
  };

  // Countdown timer calculation
  useEffect(() => {
    // Show a cozy welcome dialog representing the sweet message on page load after a very brief delay
    const timer = setTimeout(() => {
      setModalData({
        title: "Lời chào từ anh Nguyễn Thanh Hà",
        desc: "Chào mừng em đến với góc may mắn nhỏ của mình! Nay anh có đôi lời muốn gửi gắm đến em trước khi em bước vào kì thi quan trọng nhất trong đời học sinh, chúc em nhìu sức khỏe nhó 🎓🌸"
      });
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Countdown timer calculation
  useEffect(() => {
    const examDate = new Date("Jun 11, 2026 07:30:00").getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = examDate - now;

      if (distance < 0) {
        setCountdown({
          days: "00",
          hours: "00",
          minutes: "00",
          seconds: "00"
        });
        clearInterval(interval);
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setCountdown({
        days: days.toString().padStart(2, '0'),
        hours: hours.toString().padStart(2, '0'),
        minutes: minutes.toString().padStart(2, '0'),
        seconds: seconds.toString().padStart(2, '0')
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Ambient Falling Particles Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Spawn initial falling elements nicely scattered
    const list: Particle[] = [];
    for (let i = 0; i < 35; i++) {
      list.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: Math.random() * 8 + 5,
        speedY: Math.random() * 1 + 0.6,
        speedX: (Math.random() - 0.5) * 0.8,
        type: Math.random() > 0.45 ? 'petal' : 'clover',
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 1 - 0.5,
        color: '',
        alpha: Math.random() * 0.4 + 0.45
      });
    }
    particlesRef.current = list;

    let animId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const currentList = particlesRef.current;

      for (let i = 0; i < currentList.length; i++) {
        const p = currentList[i];

        if (p.type === 'heart') {
          p.x += p.speedX;
          p.y += p.speedY;
          p.speedY += 0.04; // gravity logic for hearts
          p.rotation += p.rotationSpeed;
          p.alpha -= p.decay || 0.015;

          if (p.alpha <= 0) {
            currentList.splice(i, 1);
            i--;
            continue;
          }
        } else {
          // Standard falling physics for petals & clovers
          p.y += p.speedY;
          p.x += p.speedX;
          p.rotation += p.rotationSpeed;

          if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
          }
          if (p.x < -20 || p.x > canvas.width + 20) {
            p.x = Math.random() * canvas.width;
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.alpha;

        if (p.type === 'petal') {
          // Beautiful falling Sakura Pink Petal
          ctx.beginPath();
          ctx.fillStyle = 'rgba(254, 205, 211, 0.8)';
          ctx.ellipse(0, 0, p.size, p.size / 1.5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'clover') {
          // Fortunate Green Clover
          ctx.fillStyle = 'rgba(167, 243, 208, 0.7)';
          for (let j = 0; j < 4; j++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.ellipse(p.size / 2, 0, p.size / 2.4, p.size / 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (p.type === 'heart') {
          // Floating bursting hearts
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, p.size / 4);
          ctx.quadraticCurveTo(0, 0, -p.size / 2, 0);
          ctx.quadraticCurveTo(-p.size, 0, -p.size, p.size / 2);
          ctx.quadraticCurveTo(-p.size, p.size, 0, p.size * 1.3);
          ctx.quadraticCurveTo(p.size, p.size, p.size, p.size / 2);
          ctx.quadraticCurveTo(p.size, 0, p.size / 2, 0);
          ctx.quadraticCurveTo(0, 0, 0, p.size / 4);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Display specific randomly selected charm message
  const handleRandomizeCharm = () => {
    playSound('sparkle');
    let rand = CHARMS_DATA[Math.floor(Math.random() * CHARMS_DATA.length)];
    // Make sure we rotate to a fresh one if possible
    if (currentCharm && rand.title === currentCharm.title) {
      const filtered = CHARMS_DATA.filter(c => c.title !== currentCharm.title);
      rand = filtered[Math.floor(Math.random() * filtered.length)];
    }
    setCurrentCharm(rand);
  };

  return (
    <div className="relative min-h-screen text-slate-800 selection:bg-pink-200 selection:text-pink-900 overflow-x-hidden bg-gradient-to-tr from-pink-50 via-purple-50 to-indigo-50 font-sans pb-24">
      {/* Interactive Floating Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-10" />

      {/* Floating Sound Toggle Control */}
      <div className="fixed bottom-6 right-6 z-50">
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleToggleMute}
          id="sound-toggle-btn"
          className="w-12 h-12 rounded-full bg-white/90 hover:bg-pink-100 text-pink-500 shadow-lg flex items-center justify-center border border-pink-200 transition-colors duration-300 backdrop-blur-md"
          title="Bật/Tắt âm thanh"
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5 text-slate-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-pink-500 animate-pulse" />
          )}
        </motion.button>
      </div>

      {/* HEADER SECTION */}
      <header className="relative pt-16 pb-8 px-4 max-w-4xl mx-auto text-center z-20">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-pink-100/90 text-pink-600 font-semibold text-sm mb-5 border border-pink-200 shadow-sm animate-pulse-soft"
        >
          <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
          <span>Gửi đến em ❤️</span>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 mb-5 tracking-tight"
        >
          Lê Thị Quỳnh
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-lg md:text-xl text-slate-600 max-w-xl mx-auto font-medium"
        >
          Hãy tự tin tỏa sáng trong kì thi tốt nghiệp sắp tới em nhé!
        </motion.p>
        
        {/* Decorative Tag Pills */}
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <motion.span 
            whileHover={{ scale: 1.05 }}
            className="px-4 py-1.5 bg-white/95 border border-slate-200 text-slate-600 rounded-full text-xs md:text-sm shadow-sm flex items-center gap-1.5 animate-float-slow"
          >
            🎓 Lớp 12B8
          </motion.span>
          <motion.span 
            whileHover={{ scale: 1.05 }}
            className="px-4 py-1.5 bg-white/95 border border-slate-200 text-slate-600 rounded-full text-xs md:text-sm shadow-sm flex items-center gap-1.5 animate-float-slow [animation-delay:1.5s]"
          >
            ✨ Sĩ tử 2008
          </motion.span>
          <motion.span 
            whileHover={{ scale: 1.05 }}
            className="px-4 py-1.5 bg-white/95 border border-slate-200 text-slate-600 rounded-full text-xs md:text-sm shadow-sm flex items-center gap-1.5 animate-float-slow [animation-delay:3s]"
          >
            🍀 11 - 12/06/2026
          </motion.span>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="relative px-4 max-w-4xl mx-auto pb-24 z-20 space-y-12">
        
        {/* COUNTDOWN COMPONENT */}
        <section className="glass-panel p-6 md:p-8 rounded-3xl shadow-xl border border-white/40 text-center relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-pink-200/20 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-200/20 rounded-full blur-2xl"></div>
          
          <h3 className="text-sm uppercase tracking-wider text-slate-500 font-bold mb-5 flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-ping"></span>
            Đồng hồ đếm ngược ngày thi
          </h3>
          
          {/* Days / Hours / Mins / Secs display */}
          <div className="grid grid-cols-4 gap-3 md:gap-5 max-w-md mx-auto mb-6">
            <div className="bg-white/90 rounded-2xl p-3 md:p-4 shadow-sm border border-pink-100/80 transition-all hover:bg-pink-50/55">
              <div className="text-3xl md:text-5xl font-extrabold text-pink-500 tabular-nums">
                {countdown.days}
              </div>
              <div className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase mt-1">Ngày</div>
            </div>
            <div className="bg-white/90 rounded-2xl p-3 md:p-4 shadow-sm border border-purple-100/80 transition-all hover:bg-purple-50/55">
              <div className="text-3xl md:text-5xl font-extrabold text-purple-600 tabular-nums">
                {countdown.hours}
              </div>
              <div className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase mt-1">Giờ</div>
            </div>
            <div className="bg-white/90 rounded-2xl p-3 md:p-4 shadow-sm border border-indigo-100/80 transition-all hover:bg-indigo-50/55">
              <div className="text-3xl md:text-5xl font-extrabold text-indigo-600 tabular-nums">
                {countdown.minutes}
              </div>
              <div className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase mt-1">Phút</div>
            </div>
            <div className="bg-white/90 rounded-2xl p-3 md:p-4 shadow-sm border border-cyan-100/80 transition-all hover:bg-cyan-50/55">
              <div className="text-3xl md:text-5xl font-extrabold text-cyan-600 tabular-nums">
                {countdown.seconds}
              </div>
              <div className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase mt-1">Giây</div>
            </div>
          </div>
          
          <p className="text-sm text-slate-500 italic max-w-xl mx-auto px-2">
            "Kỳ thi Tốt nghiệp THPT 2026 chính thức diễn ra vào ngày 11 và 12 tháng 06 năm 2026. Từng giây trôi qua đều đưa em đến gần hơn với cánh cửa đại học mơ ước!"
          </p>
        </section>

        {/* SWEET COMMEMORATIVE LETTER */}
        <section className="glass-panel rounded-3xl shadow-xl overflow-hidden relative border border-white/50">
          <div className="bg-gradient-to-r from-pink-400 via-purple-500 to-indigo-500 p-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">💌</span>
              <div>
                <h3 className="font-bold text-base md:text-lg">Gửi lời chúc đến em</h3>
                <p className="text-xs text-pink-100 font-medium">Lê Thị Quỳnh - lớp 12B8 trường THPT Trần Văn Kỷ</p>
              </div>
            </div>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSound('chime');
                setIsLetterOpen(!isLetterOpen);
              }}
              className="px-4 py-2 bg-white text-pink-600 hover:bg-pink-50 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1"
            >
              <span>{isLetterOpen ? "Khép Thư" : "Đọc Thư"}</span>
              {isLetterOpen ? (
                <MailOpen className="w-3.5 h-3.5" />
              ) : (
                <Mail className="w-3.5 h-3.5" />
              )}
            </motion.button>
          </div>
          
          {/* Animated Letter Content using Framer Motion */}
          <AnimatePresence initial={false}>
            {isLetterOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="overflow-hidden bg-white/95"
              >
                <div className="p-6 md:p-10 space-y-6 text-slate-700 leading-relaxed relative">
                  {/* Watermark/grid letter texture effect */}
                  <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]"></div>
                  
                  <p className="font-bold text-lg text-pink-600">Chào em nhé........!</p>
                  <p>
                    Vậy là kỳ thi tốt nghiệp cũng đã đến rồi. Anh muốn chúc em có thật nhiều sức khỏe, sự bình tĩnh và tự tin để bước vào những ngày thi sắp tới. Đây có lẽ là một trong những cột mốc quan trọng của tuổi học trò, nên chắc chắn em sẽ có chút áp lực và lo lắng. Nhưng anh tin rằng những gì em đã cố gắng, những kiến thức em đã tích lũy trong suốt thời gian qua sẽ giúp em hoàn thành tốt kỳ thi này.
                  </p>
                  <p>
                    Đừng tự tạo quá nhiều áp lực cho bản thân nhé. Cứ làm bài bằng tất cả khả năng của mình, giữ một tinh thần thoải mái và tin tưởng vào chính mình. Kết quả cuối cùng rất quan trọng, nhưng những nỗ lực mà em đã bỏ ra trong suốt chặng đường vừa qua cũng đáng được trân trọng không kém.
                  </p>
                  <p>
                    Những ngày thi nhớ ngủ đủ giấc, ăn uống đầy đủ và giữ gìn sức khỏe. Vào phòng thi thì cứ bình tĩnh đọc kỹ đề, làm từng câu một và đừng quá lo lắng nếu gặp câu khó. Anh tin em sẽ vượt qua kỳ thi này một cách thật tốt.
                  </p>
                  <p>
                    Chúc em có những ngày thi thật thuận lợi, gặp nhiều may mắn, làm bài suôn sẻ và đạt được kết quả như mong đợi. Mong rằng sau khi kết thúc kỳ thi, em sẽ có thể mỉm cười thật vui vì đã cố gắng hết mình. Cố lên nhé, anh sẽ âm thầm cổ vũ cho em!
                  </p>
                  
                  <div className="pt-6 border-t border-slate-100 flex justify-between items-center flex-wrap gap-4 mt-8">
                    <div>
                      <span className="text-xs text-slate-400">Gửi từ một góc nhỏ bình yên...</span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Mùa thi tốt nghiệp 2026</p>
                      <p className="font-handwritten text-3xl text-pink-500 mt-1">Nguyễn Thanh Hà</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* LUCKY CHARM SYSTEM & GÓC NHẮC NHỞ */}
        <section className="grid md:grid-cols-2 gap-8">
          
          {/* Left Panel: Click to get lucky charms */}
          <div className="glass-panel p-6 rounded-3xl shadow-lg border border-white/40 flex flex-col justify-between h-full bg-white/70">
            <div>
              <span className="inline-block p-1.5 px-3 bg-amber-100 text-amber-600 rounded-xl mb-3 text-xs font-bold">
                🍀 Bùa Hộ Mệnh tinh thần
              </span>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Hộp Quà May Mắn Cho Em</h3>
              <p className="text-xs md:text-sm text-slate-600 mb-6">
                Hãy nhấn vào nút may mắn bên dưới để mở ngẫu nhiên chiếc bùa chúc may mắn cho môn thi dành riêng cho em!
              </p>
            </div>

            <div className="flex flex-col items-center justify-center p-6 bg-pink-50/40 rounded-2xl border border-pink-100/50 min-h-[220px] relative">
              <AnimatePresence mode="wait">
                {currentCharm ? (
                  <motion.div 
                    key={currentCharm.title}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                    className="text-center w-full"
                  >
                    <div className="text-5xl mb-3 filter drop-shadow-sm animate-bounce">
                      {currentCharm.icon}
                    </div>
                    <h4 className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-600 to-indigo-600 text-base md:text-lg mb-1.5">
                      {currentCharm.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                      {currentCharm.desc}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="closed"
                    className="text-center"
                  >
                    <div className="text-5xl mb-3 animate-pulse">🎁</div>
                    <h4 className="font-bold text-slate-700 text-sm md:text-base">Hộp quà đang chờ Quỳnh mở...</h4>
                    <p className="text-xs text-slate-400 mt-1">Mỗi bùa may mắn chứa một thông điệp năng lượng tích cực khác nhau!</p>
                  </motion.div>
                )}
              </AnimatePresence>
              
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRandomizeCharm}
                className="mt-6 px-5 py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 text-white font-bold rounded-xl shadow-md text-xs flex items-center gap-2 hover:opacity-95"
              >
                <Sparkles className="w-4 h-4 animate-spin-slow text-yellow-200" />
                <span>Nhận Bùa May Mắn</span>
              </motion.button>
            </div>
          </div>

          {/* Right Panel: Important checklist and reminders */}
          <div className="glass-panel p-6 rounded-3xl shadow-lg border border-white/40 flex flex-col justify-between h-full bg-white/70">
            <div>
              <span className="inline-block p-1.5 px-3 bg-indigo-100 text-indigo-600 rounded-xl mb-3 text-xs font-bold">
                🔔 Góc nhắc nhở!
              </span>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Một vài lời nhắc nho nhỏ</h3>
              <p className="text-xs md:text-sm text-slate-600 mb-4">
                Trước ngày thi, em hãy ghi nhớ những điều này để đạt tự tin 100% nhé:
              </p>
            </div>

            <ul className="space-y-4 my-2 text-xs md:text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                  <Check className="w-3.5 h-3.5 stroke-[3px]" />
                </span>
                <span>Ngủ đủ giấc (ít nhất 7 tiếng mỗi ngày) để đảm bảo sức khỏe và có tinh thái tốt nhất.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                  <Check className="w-3.5 h-3.5 stroke-[3px]" />
                </span>
                <span>Trước ngày thi kiểm tra kĩ: CCCD, thẻ dự thi, bút chì, bút mực xanh, thước kẻ, máy tính.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                  <Check className="w-3.5 h-3.5 stroke-[3px]" />
                </span>
                <span>Ăn uống lành mạnh, tránh các món lạ gây đau bụng đặc biệt là trước ngày thi.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                  <Check className="w-3.5 h-3.5 stroke-[3px]" />
                </span>
                <span>Nhớ mang theo nụ cười thật tươi và niềm tin tuyệt đối vào chính bản thân mình!</span>
              </li>
            </ul>

            <div className="mt-5 bg-indigo-50/60 rounded-xl p-3 text-center border border-indigo-100/50">
              <div className="text-xs text-indigo-700 font-bold mb-0.5">💡 Tips nhỏ từ anh:</div>
              <div className="text-[11px] text-indigo-900 leading-relaxed">
                Nếu lỡ có câu hỏi nào khó làm em run, hãy hít thở thật sâu trong 3 giây để cân bằng lại nhịp tim nhé!
              </div>
            </div>
          </div>
        </section>

        {/* CHEER/BLESSING EVENT BOX */}
        <section className="glass-panel p-8 rounded-3xl text-center space-y-5 relative overflow-hidden bg-white/70">
          <div className="absolute inset-0 bg-cover bg-center opacity-[0.02] pointer-events-none" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=200')" }}></div>
          
          <div className="text-4xl animate-bounce">🎓🎉</div>
          <h3 className="text-2xl font-bold text-slate-800">Cổng Trường Đại Học Đang Chờ Đón Em</h3>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            Bất cứ khi nào em cảm thấy mệt mỏi trong quá trình ôn luyện, hãy ghé thăm trang web này và click vào nút "Gửi Năng Lượng" bên dưới. Hàng ngàn trái tim và lời chúc sẽ bay lên để tiếp thêm sức mạnh cho em!
          </p>
          
          <div className="flex flex-col items-center justify-center gap-4 pt-3">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={triggerHeartBurst}
              className="px-8 py-4 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-600 text-white font-extrabold rounded-full shadow-lg hover:shadow-xl transition-all text-base md:text-lg flex items-center gap-3 cursor-pointer select-none"
            >
              <Heart className="w-5 h-5 fill-white text-white animate-pulse" />
              <span>GỬI NĂNG LƯỢNG CHO EM</span>
              <Sparkles className="w-5 h-5 text-white animate-spin-slow" />
            </motion.button>
            
            <div className="text-xs text-slate-400 font-medium">
              Đã có <motion.span key={cheerCount} className="text-pink-500 font-extrabold text-base inline-block p-1 bg-pink-50 rounded px-2" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.2 }}>{cheerCount.toLocaleString()}</motion.span> lượt gửi may mắn tới em từ trang web này!
            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200/50 py-10 text-center text-slate-400 text-xs z-20 relative space-y-2 max-w-4xl mx-auto">
        <p className="text-sm text-pink-500 font-bold animate-pulse-soft">Trang web này anh làm dành riêng cho em ❤️</p>
        <p className="font-medium">Chúc em thi tốt - Good luck 🍀</p>
        <p className="text-[10px]">Made with love by Nguyen Thanh Ha</p>
      </footer>

      {/* CUSTOM LOVELY ALERTS MODAL */}
      <AnimatePresence>
        {modalData && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4"
            onClick={() => setModalData(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white p-6 rounded-3xl max-w-sm w-full shadow-2xl border border-pink-100/90 text-center space-y-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-pink-100 text-pink-500 rounded-full flex items-center justify-center mx-auto text-3xl">
                🌸
              </div>
              <h4 className="text-lg font-bold text-slate-800">{modalData.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{modalData.desc}</p>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setModalData(null)}
                className="w-full py-2.5 bg-gradient-to-r from-pink-500 to-indigo-600 text-white font-bold rounded-xl text-sm transition-all"
              >
                Đồng ý
              </motion.button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
