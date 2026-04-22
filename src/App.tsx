import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Square, Terminal, Disc3, ShieldAlert, Cpu } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const MIN_SPEED = 60;

type Point = { x: number, y: number };

type GameState = {
  snake: Point[];
  direction: Point;
  food: Point;
  score: number;
  gameOver: boolean;
  gameStarted: boolean;
  speed: number;
};

// Dummy AI generated music tracks using reliable public domain / CC0 sources
const TRACKS = [
  { id: 1, title: 'NEURAL_OSCILLATIONS_V1.ogg', url: 'https://actions.google.com/sounds/v1/music/club_music_mix.ogg', duration: 'SYNTH_CORE' },
  { id: 2, title: 'SYSTEM_BREACH_PROTOCOL.ogg', url: 'https://actions.google.com/sounds/v1/music/dance_music_mix.ogg', duration: 'CYBER_WAVE' },
  { id: 3, title: 'GHOST_IN_THE_MACHINE.ogg', url: 'https://actions.google.com/sounds/v1/music/cinematic_ambience.ogg', duration: 'AMBIENT_VOID' },
];

export default function App() {
  // --- Audio State ---
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const currentTrack = TRACKS[currentTrackIndex];

  // --- Game State ---
  const [gameState, setGameState] = useState<GameState>({
    snake: [{ x: 10, y: 10 }],
    direction: { x: 0, y: 0 },
    food: { x: 15, y: 15 },
    score: 0,
    gameOver: false,
    gameStarted: false,
    speed: INITIAL_SPEED,
  });

  const [highScore, setHighScore] = useState(0);

  // --- Audio Effects & Controls ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.3; // Default lower volume
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error('Audio play blocked:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const p = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(isNaN(p) ? 0 : p);
    }
  };

  const handleAudioEnd = () => nextTrack();

  // --- Game Loop ---
  useEffect(() => {
    if (!gameState.gameStarted || gameState.gameOver || (gameState.direction.x === 0 && gameState.direction.y === 0)) return;

    const interval = setInterval(() => {
      setGameState(prev => {
        if (prev.gameOver || !prev.gameStarted) return prev;

        const head = prev.snake[0];
        const newHead = { x: head.x + prev.direction.x, y: head.y + prev.direction.y };

        // Wall Collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          if (prev.score > highScore) setHighScore(prev.score);
          return { ...prev, gameOver: true };
        }

        // Self Collision
        if (prev.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          if (prev.score > highScore) setHighScore(prev.score);
          return { ...prev, gameOver: true };
        }

        const newSnake = [newHead, ...prev.snake];
        let newScore = prev.score;
        let newFood = prev.food;
        let newSpeed = prev.speed;

        // Food Collision
        if (newHead.x === prev.food.x && newHead.y === prev.food.y) {
          newScore += Math.floor(100 * (INITIAL_SPEED / prev.speed)); // More points for faster speed
          newSpeed = Math.max(MIN_SPEED, prev.speed - 5); // Increase speed
          
          while (true) {
            newFood = { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
            // eslint-disable-next-line no-loop-func
            if (!newSnake.some(s => s.x === newFood.x && s.y === newFood.y)) break;
          }
        } else {
          newSnake.pop(); // Remove tail
        }

        return { ...prev, snake: newSnake, score: newScore, food: newFood, speed: newSpeed };
      });
    }, gameState.speed);

    return () => clearInterval(interval);
  }, [gameState.gameStarted, gameState.gameOver, gameState.speed, gameState.direction.x, gameState.direction.y, highScore]);

  // --- Input Handling ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent zooming/scrolling on arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      setGameState(prev => {
        if (prev.gameOver) return prev;

        let newDir = prev.direction;
        let started = prev.gameStarted;

        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            if (prev.direction.y !== 1) newDir = { x: 0, y: -1 };
            started = true;
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            if (prev.direction.y !== -1) newDir = { x: 0, y: 1 };
            started = true;
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            if (prev.direction.x !== 1) newDir = { x: -1, y: 0 };
            started = true;
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            if (prev.direction.x !== -1) newDir = { x: 1, y: 0 };
            started = true;
            break;
        }
        
        return { ...prev, direction: newDir, gameStarted: started };
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const resetGame = () => {
    setGameState({
      snake: [{ x: 10, y: 10 }],
      direction: { x: 0, y: -1 }, // Auto start upwards
      food: { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) },
      score: 0,
      gameOver: false,
      gameStarted: true,
      speed: INITIAL_SPEED,
    });
  };

  return (
    <div className="bg-[#020617] text-slate-100 min-h-screen flex flex-col items-center justify-center p-6 font-sans">
      
      {/* Hidden Audio Player */}
      <audio 
        ref={audioRef} 
        src={currentTrack.url} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleAudioEnd}
      />

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
        
        {/* Left Panel: Stats & Info */}
        <div className="col-span-1 md:col-span-3 flex flex-col gap-4">
            
            <div className="glass-panel p-6 rounded-xl neon-border-cyan flex flex-col gap-4">
                <div>
                   <h1 className="text-2xl font-black tracking-tighter neon-cyan mb-1">NEON<span className="text-fuchsia-500">PULSE</span></h1>
                   <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">v. 1.0.8 // MAIN_THREAD</p>
                </div>
                
                <div className="space-y-3 font-mono mt-2">
                    <div className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                        <span className="text-slate-400 text-xs">SCORE</span>
                        <span className="text-2xl font-black text-white">{gameState.score.toString().padStart(6, '0')}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                        <span className="text-slate-400 text-xs text-fuchsia-400">HI-SCORE</span>
                        <span className="text-xl font-black text-fuchsia-400">{highScore.toString().padStart(6, '0')}</span>
                    </div>
                </div>

                <div className="mt-2 flex items-center gap-2 text-xs text-rose-500 font-bold uppercase tracking-widest">
                    <Cpu size={14} />
                    <span>SYS.OVERCLOCK: {Math.floor(((INITIAL_SPEED - gameState.speed) / INITIAL_SPEED) * 100)}%</span>
                </div>
            </div>

            {/* Visual Instructions */}
            <div className="glass-panel p-6 rounded-xl hidden md:flex flex-col gap-3">
                <div className="flex items-center gap-2 text-cyan-400 mb-1">
                    <Terminal size={14} /> 
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-500">USER_MANUAL</span>
                </div>
                <div className="space-y-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                   <p>&gt; USE [W,A,S,D] OR [ARROWS] TO MANEUVER.</p>
                   <p>&gt; CONSUME RED PACKETS TO ALLOCATE MEMORY.</p>
                   <p className="text-fuchsia-400">&gt; AVOID WALLS AND SELF-INTERSECTION.</p>
                </div>
            </div>
        </div>

        {/* Center Panel: Game Board */}
        <div className="col-span-1 md:col-span-6 flex justify-center items-center flex-col relative">
            
            <div className={`board-container w-full aspect-square max-w-[500px] grid ${gameState.gameOver ? 'board-container-dead' : ''}`}
                 style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}>
                
                {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                    const x = i % GRID_SIZE;
                    const y = Math.floor(i / GRID_SIZE);
                    
                    const isHead = gameState.snake[0].x === x && gameState.snake[0].y === y;
                    const isBody = gameState.snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
                    const isFood = gameState.food.x === x && gameState.food.y === y;

                    let className = 'grid-cell';
                    if (isHead) className += gameState.gameOver ? ' cell-snake-head-dead' : ' cell-snake-head z-10';
                    else if (isBody) className += gameState.gameOver ? ' cell-snake-body-dead' : ' cell-snake-body z-10';
                    else if (isFood) className += ' cell-food z-10';

                    return <div key={i} className={className} />;
                })}

                {/* Overlays */}
                {!gameState.gameStarted && !gameState.gameOver && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 backdrop-blur-md z-20">
                        <button onClick={resetGame} className="btn-cyber px-8 py-4 text-sm font-bold tracking-widest text-white shadow-lg">
                           &gt; INITIATE_HACK &lt;
                        </button>
                    </div>
                )}

                {gameState.gameOver && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-md z-20">
                        <ShieldAlert size={48} className="text-fuchsia-500 mb-4" />
                        <h2 className="text-3xl text-fuchsia-500 font-black mb-2 tracking-tighter neon-fuchsia">SYSTEM_FAILURE</h2>
                        <p className="text-slate-400 mb-8 text-sm font-bold uppercase tracking-widest">MEMORY.ALLOCATED: {gameState.score}</p>
                        <button onClick={resetGame} className="btn-cyber px-6 py-3 text-sm font-bold uppercase tracking-widest hover:border-fuchsia-500 hover:text-white">
                           &gt; REBOOT_SEQUENCE &lt;
                        </button>
                    </div>
                )}
            </div>

            {/* Mobile Controls (Rendered on smaller screens naturally by CSS, but available always if clicked) */}
            <div className="grid grid-cols-3 gap-2 mt-6 md:hidden w-48">
                <div></div>
                <button className="btn-cyber p-4 flex justify-center" onClick={() => setGameState(p => (!p.gameOver && p.direction.y !== 1 ? {...p, direction: {x: 0, y: -1}, gameStarted: true} : p))}>↑</button>
                <div></div>
                <button className="btn-cyber p-4 flex justify-center" onClick={() => setGameState(p => (!p.gameOver && p.direction.x !== 1 ? {...p, direction: {x: -1, y: 0}, gameStarted: true} : p))}>←</button>
                <button className="btn-cyber p-4 flex justify-center" onClick={() => setGameState(p => (!p.gameOver && p.direction.y !== -1 ? {...p, direction: {x: 0, y: 1}, gameStarted: true} : p))}>↓</button>
                <button className="btn-cyber p-4 flex justify-center" onClick={() => setGameState(p => (!p.gameOver && p.direction.x !== -1 ? {...p, direction: {x: 1, y: 0}, gameStarted: true} : p))}>→</button>
            </div>
        </div>

        {/* Right Panel: Audio Player */}
        <div className="col-span-1 md:col-span-3 flex flex-col justify-end gap-4 h-full">
            <div className="glass-panel p-6 rounded-xl neon-border-fuchsia flex flex-col gap-4">
                <div className="flex items-center gap-2 mb-2 pb-4 border-b border-white/5">
                    <Disc3 className={`text-fuchsia-400 ${isPlaying ? 'animate-spin' : ''}`} size={16} />
                    <span className="text-xs font-bold tracking-widest uppercase text-slate-500">Music Library</span>
                </div>

                <div className="mb-2">
                    <p className="text-[10px] font-bold uppercase text-slate-500 tracking-widest mb-1">Now Visualizing</p>
                    <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
                    <p className="text-[10px] text-fuchsia-400 uppercase tracking-widest mt-1">Class :: {currentTrack.duration}</p>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden relative mb-2">
                    <div 
                        className="h-full bg-cyan-400 absolute top-0 left-0 transition-all duration-300 ease-linear shadow-[0_0_10px_#22d3ee]" 
                        style={{ width: `${progress}%` }} 
                    />
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between gap-4 py-2 border-t border-white/5 mt-2">
                    <button 
                        onClick={togglePlay}
                        className="w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center hover:scale-105 transition-transform"
                        title="Toggle Playback"
                    >
                        {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-1" />}
                    </button>
                    
                    <button 
                        onClick={nextTrack}
                        className="text-slate-400 hover:text-white transition-colors"
                        title="Skip Sequence"
                    >
                        <SkipForward size={24} />
                    </button>
                </div>

                <div className="flex gap-2">
                     {TRACKS.map((t, idx) => (
                         <div 
                            key={t.id} 
                            className={`h-1 flex-1 rounded ${idx === currentTrackIndex ? 'bg-fuchsia-500 shadow-[0_0_8px_#f0abfc]' : 'bg-slate-800'}`}
                         />
                     ))}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}
