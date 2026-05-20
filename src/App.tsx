import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Brain, MapPin, Activity, Send, Terminal, Radar, Plus, Check, Zap, Scroll, Target, Shield, Crosshair, Sparkles, Swords, Coins, Leaf, User, Package, Trophy } from 'lucide-react';
import { askLuna, generateMissions, MissionData } from './services/geminiService';

interface Item {
  id: string;
  name: string;
  desc: string;
  type: 'heal_hp' | 'heal_mp' | 'buff_xp' | 'buff_gold';
  value: number;
  quantity: number;
}

interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  unlocked: boolean;
}

const JOBS = [
  { id: 'none', name: 'Aprendiz', icon: User, desc: 'Sin bonificaciones. El comienzo de todo.' },
  { id: 'budoka', name: 'Budoka', icon: Shield, desc: '+2 HP extra al curarse, +1 Fuerza al completar tareas.' },
  { id: 'sword_dancer', name: 'Bailarín de Espadas', icon: Swords, desc: '+2 MP extra al recuperar, +1 Voluntad extra.' },
  { id: 'spellshaper', name: 'Tejedor de Hechizos', icon: Sparkles, desc: '+20% XP en todo. +1 Inteligencia.' },
  { id: 'brigand', name: 'Bandolero', icon: Coins, desc: '+30% Oro. Agilidad en completar tareas.' },
  { id: 'florancer', name: 'Floramántico', icon: Leaf, desc: 'Sinergia natural. +1 Percepción en todas las tareas.' }
];

export default function App() {
  const [hp, setHp] = useState(75);
  const [mp, setMp] = useState(40);
  const [level, setLevel] = useState(21);
  const [xp, setXp] = useState(14250);
  const [gold, setGold] = useState(1204);
  const [stats, setStats] = useState({ fuerza: 15, inteligencia: 20, voluntad: 18, percepcion: 16 });
  const [activeJob, setActiveJob] = useState('none');
  const [showJobModal, setShowJobModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [inventory, setInventory] = useState<Item[]>([
    { id: 'pot_hp', name: 'Poción de Salud Media', desc: 'Restaura 25 HP.', type: 'heal_hp', value: 25, quantity: 3 },
    { id: 'pot_mp', name: 'Éter Inferior', desc: 'Restaura 20 MP.', type: 'heal_mp', value: 20, quantity: 2 },
    { id: 'scroll_xp', name: 'Pergamino de Sabiduría', desc: 'Otorga 150 extra XP al instante.', type: 'buff_xp', value: 150, quantity: 1 }
  ]);
  const [diaryInput, setDiaryInput] = useState('');
  const [logs, setLogs] = useState<{ id: string, text: string, type: 'user' | 'system' }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [isGeneratingMissions, setIsGeneratingMissions] = useState<'Habito' | 'Diaria' | 'Pendiente' | null>(null);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: 'first_blood', name: 'Primera Sangre', desc: 'Completa tu primera misión.', icon: '🏆', unlocked: false },
    { id: 'level_10', name: 'Despertar', desc: 'Alcanza el Nivel 25.', icon: '🌟', unlocked: false },
    { id: 'wealth', name: 'Mercader', desc: 'Acumula más de 2000 G.', icon: '💰', unlocked: false },
    { id: 'google_fit', name: 'Ciborg', desc: 'Enlaza exitosamente Google Fit.', icon: '🦾', unlocked: false },
    { id: 'explorer', name: 'Explorador', desc: 'Realiza un ping de Radar.', icon: '📡', unlocked: false }
  ]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const [habits, setHabits] = useState<MissionData[]>([
    { id: 'h1', title: 'Ejercicios de Respiración', desc: 'Mantener la calma en el caos.', xp: 15, gold: 5, stat: 'voluntad', statAdd: 1, type: 'Habito' },
    { id: 'h2', title: 'Anclaje de Realidad', desc: '5 min de mindfulness para estabilizar la sincronización mental.', xp: 20, gold: 10, stat: 'voluntad', statAdd: 1, type: 'Habito' }
  ]);
  const [dailies, setDailies] = useState<MissionData[]>([
    { id: 'd1', title: 'Dominio Estructural (AutoCAD)', desc: 'Trazar 3 bocetos isométricos de prueba y optimizar hotkeys.', xp: 200, gold: 60, stat: 'percepcion', statAdd: 2, type: 'Diaria' },
    { id: 'd2', title: 'Patrullaje Físico', desc: 'Superar 6000 pasos en el exterior.', xp: 100, gold: 30, stat: 'fuerza', statAdd: 1, type: 'Diaria' },
    { id: 'd3', title: 'Purgar el Vacío', desc: 'Escribir 10 minutos de diario reflexivo y gratitud.', xp: 150, gold: 40, stat: 'percepcion', statAdd: 2, type: 'Diaria' }
  ]);
  const [todos, setTodos] = useState<MissionData[]>([
    { id: 't4', title: '[Urgente] Reestructuración Cognitiva', desc: 'Identificar un pensamiento negativo intrusivo y refutarlo con lógica.', xp: 500, gold: 150, stat: 'voluntad', statAdd: 4, type: 'Pendiente' },
    { id: 't1', title: '[Urgente] Auditoría Avanzada (Office)', desc: 'Programar Macros de VBA en Excel para automatizar reportes.', xp: 400, gold: 150, stat: 'inteligencia', statAdd: 3, type: 'Pendiente' },
    { id: 't2', title: '[Oculta] Iluminación del Abismo (Photoshop)', desc: 'Dominar modos de fusión y Matte Painting para Concept Art.', xp: 600, gold: 300, stat: 'percepcion', statAdd: 4, type: 'Pendiente' },
    { id: 't3', title: 'Epifanía del Creador', desc: 'Diseñar la mecánica de un jefe (GDD).', xp: 500, gold: 200, stat: 'percepcion', statAdd: 3, type: 'Pendiente' }
  ]);

  const addLog = (text: string, type: 'user' | 'system') => {
    setLogs(prev => [...prev, { id: Math.random().toString(36).substring(7), text, type }]);
  };

  const handleCompleteMission = (missionId: string, type: string) => {
    let missionToComplete: MissionData | undefined;
    
    if (type === 'Habito') {
      missionToComplete = habits.find(m => m.id === missionId);
      // Habits don't get removed, just flash effect
    } else if (type === 'Diaria') {
      missionToComplete = dailies.find(m => m.id === missionId);
      setDailies(prev => prev.filter(m => m.id !== missionId));
    } else {
      missionToComplete = todos.find(m => m.id === missionId);
      setTodos(prev => prev.filter(m => m.id !== missionId));
    }

    if (missionToComplete) {
      let finalXp = missionToComplete.xp;
      let finalGold = missionToComplete.gold;
      let finalFuerza = missionToComplete.stat === 'fuerza' ? missionToComplete.statAdd : 0;
      let finalInteligencia = missionToComplete.stat === 'inteligencia' ? missionToComplete.statAdd : 0;
      let finalVoluntad = missionToComplete.stat === 'voluntad' ? missionToComplete.statAdd : 0;
      let finalPercepcion = missionToComplete.stat === 'percepcion' ? missionToComplete.statAdd : 0;
      let hpRec = 2;
      let mpRec = 1;

      // Apply Job Bonuses
      if (activeJob === 'spellshaper') finalXp = Math.floor(finalXp * 1.2);
      if (activeJob === 'brigand') finalGold = Math.floor(finalGold * 1.3);
      if (activeJob === 'budoka') { hpRec += 2; finalFuerza += 1; }
      if (activeJob === 'sword_dancer') { mpRec += 2; finalVoluntad += 1; }
      if (activeJob === 'spellshaper') finalInteligencia += 1;
      if (activeJob === 'florancer') finalPercepcion += 1;

      setXp(x => x + finalXp);
      setGold(g => g + finalGold);
      setStats(s => ({
        fuerza: s.fuerza + finalFuerza,
        inteligencia: s.inteligencia + finalInteligencia,
        voluntad: s.voluntad + finalVoluntad,
        percepcion: s.percepcion + finalPercepcion
      }));
      setHp(h => Math.min(100, h + hpRec));
      setMp(m => Math.min(100, m + mpRec));
      
      let dropLog = '';
      if (Math.random() < 0.3) {
         const dropRandom = Math.random();
         let droppedItem: Item | null = null;
         if (dropRandom < 0.5) droppedItem = { id: 'pot_hp', name: 'Poción de Salud Media', desc: 'Restaura 25 HP.', type: 'heal_hp', value: 25, quantity: 1 };
         else if (dropRandom < 0.8) droppedItem = { id: 'pot_mp', name: 'Éter Inferior', desc: 'Restaura 20 MP.', type: 'heal_mp', value: 20, quantity: 1 };
         else droppedItem = { id: 'scroll_xp', name: 'Pergamino de Sabiduría', desc: 'Otorga 150 extra XP al instante.', type: 'buff_xp', value: 150, quantity: 1 };
         
         const dItem = droppedItem;
         setInventory(prev => {
            const existingIndex = prev.findIndex(i => i.id === dItem.id);
            if (existingIndex > -1) {
                const newInv = [...prev];
                newInv[existingIndex] = { ...newInv[existingIndex], quantity: newInv[existingIndex].quantity + 1 };
                return newInv;
            }
            return [...prev, dItem];
         });
         dropLog = ` Además encontraste: 1x ${droppedItem.name}.`;
      }

      addLog(`[SISTEMA]: Has completado: ${missionToComplete.title}. +${finalXp} XP, +${finalGold} G.${dropLog}`, 'system');
    }
  };

  const handleUseItem = (itemId: string) => {
    setInventory(prev => {
      const itemIndex = prev.findIndex(i => i.id === itemId);
      if (itemIndex > -1 && prev[itemIndex].quantity > 0) {
        const item = prev[itemIndex];
        let newInventory = [...prev];
        newInventory[itemIndex] = { ...item, quantity: item.quantity - 1 };
        
        if (newInventory[itemIndex].quantity === 0) {
            newInventory = newInventory.filter(i => i.id !== itemId);
        }

        if (item.type === 'heal_hp') {
          setHp(h => Math.min(100, h + item.value));
          addLog(`[SISTEMA]: Usaste ${item.name}. Recuperaste ${item.value} HP.`, 'system');
        } else if (item.type === 'heal_mp') {
          setMp(m => Math.min(100, m + item.value));
          addLog(`[SISTEMA]: Usaste ${item.name}. Recuperaste ${item.value} MP.`, 'system');
        } else if (item.type === 'buff_xp') {
          setXp(x => x + item.value);
          addLog(`[SISTEMA]: Usaste ${item.name}. Ganaste ${item.value} XP.`, 'system');
        } else if (item.type === 'buff_gold') {
          setGold(g => g + item.value);
          addLog(`[SISTEMA]: Usaste ${item.name}. Ganaste ${item.value} Oro.`, 'system');
        }

        return newInventory;
      }
      return prev;
    });
  };

  const handleRequestMissions = async (type: 'Habito' | 'Diaria' | 'Pendiente') => {
    if (isGeneratingMissions) return;
    setIsGeneratingMissions(type);
    addLog(`Luna, necesito que visualices nuevas directrices de tipo: ${type}...`, 'user');
    
    const newMissions = await generateMissions(type, stats);
    
    if (newMissions && newMissions.length > 0) {
      const missionsWithId = newMissions.map(m => ({ ...m, id: Math.random().toString(36).substring(7), type }));
      if (type === 'Habito') setHabits(prev => [...prev, ...missionsWithId]);
      else if (type === 'Diaria') setDailies(prev => [...prev, ...missionsWithId]);
      else setTodos(prev => [...prev, ...missionsWithId]);
      
      addLog(`[LUNA]: He decodificado nuevas tareas del éter para ti. Revisa tu panel, Kuro.`, 'system');
    } else {
      addLog(`[LUNA]: Hubo interferencia en la red estelar. No pude sintonizar nuevas misiones.`, 'system');
    }
    
    setIsGeneratingMissions(null);
  };

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    addLog("[SISTEMA]: Inicializando Fragmentos del Crepúsculo... Conexión con Luna establecida. Bienvenido de nuevo, Kuro. El radar está activo.", 'system');
    
    // Check initial Google Auth status
    fetch('/api/auth/status')
      .then(res => res.json())
      .then(data => setIsGoogleConnected(data.authenticated))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsGoogleConnected(true);
        addLog("[SISTEMA]: Enlace con matriz Google Fit establecido con éxito. Biometría en línea.", 'system');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    setAchievements(prev => {
      let changed = false;
      const newAchievements = prev.map(ach => {
        if (ach.unlocked) return ach;
        
        let shouldUnlock = false;
        if (ach.id === 'wealth' && gold >= 2000) shouldUnlock = true;
        if (ach.id === 'level_10' && level >= 25) shouldUnlock = true;
        if (ach.id === 'google_fit' && isGoogleConnected) shouldUnlock = true;
        if (ach.id === 'first_blood' && xp > 14250) shouldUnlock = true;

        if (shouldUnlock) {
          changed = true;
          setTimeout(() => addLog(`[LOGRO]: ${ach.icon} ${ach.name} - ${ach.desc}`, 'system'), 0);
          return { ...ach, unlocked: true };
        }
        return ach;
      });
      return changed ? newAchievements : prev;
    });
  }, [xp, gold, level, isGoogleConnected]);

  const handleDiarySubmit = async () => {
    if (!diaryInput.trim() || isProcessing) return;
    const input = diaryInput;
    setDiaryInput('');
    addLog(input, 'user');
    setIsProcessing(true);
    const response = await askLuna(input, 'anchor');
    addLog(response, 'system');
    setIsProcessing(false);
  };

  const handleLocationPing = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    addLog("Iniciando escaneo perimetral...", 'user');
    
    setAchievements(prev => {
      const explorer = prev.find(a => a.id === 'explorer');
      if (explorer && !explorer.unlocked) {
        setTimeout(() => addLog(`[LOGRO]: ${explorer.icon} ${explorer.name} - ${explorer.desc}`, 'system'), 0);
        return prev.map(a => a.id === 'explorer' ? { ...a, unlocked: true } : a);
      }
      return prev;
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const prompt = `Kuro ha usado el Radar en Lat ${position.coords.latitude}, Lng ${position.coords.longitude} (Guayaquil). Genera un ENCUENTRO DE RPG ORNA: Un monstruo oscuro o un recurso/edificio en las cercanías.`;
          const response = await askLuna(prompt, 'encounter');
          addLog(response, 'system');
          setIsProcessing(false);
        },
        async () => {
          const prompt = `Kuro ha usado el Radar en las calles de Guayaquil (GPS bloqueado, generando encuentro aleatorio local). Genera un ENCUENTRO DE RPG ORNA: Un monstruo oscuro o un recurso/edificio.`;
          const response = await askLuna(prompt, 'encounter');
          addLog(response, 'system');
          setIsProcessing(false);
        }
      );
    } else {
        const prompt = `Kuro está en Guayaquil. Genera un ENCUENTRO DE RPG ORNA: Un monstruo oscuro o un recurso/edificio en la zona.`;
        const response = await askLuna(prompt, 'encounter');
        addLog(response, 'system');
        setIsProcessing(false);
    }
  };

  const handleConnectGoogle = async () => {
    try {
      const response = await fetch('/api/auth/url');
      if (!response.ok) throw new Error('Failed to get auth URL');
      const { url } = await response.json();
      const authWindow = window.open(url, 'oauth_popup', 'width=600,height=700');
      if (!authWindow) {
        addLog("[ERROR SENSOR]: Permita las ventanas emergentes (pop-ups) para enlazar el dispositivo.", 'system');
      }
    } catch (error) {
      console.error('OAuth error:', error);
      addLog("[ERROR SENSOR]: Configuración de API no detectada. Ajusta GOOGLE_CLIENT_ID en Secrets.", 'system');
    }
  };

  const handleHealthSync = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    if (!isGoogleConnected) {
      addLog("Iniciando protocolo de enlace con Google Fit...", 'user');
      await handleConnectGoogle();
      setIsProcessing(false);
      return;
    }

    addLog("Sincronizando biometría real desde los registros de Fit...", 'user');
    
    try {
      const response = await fetch('/api/fitness/steps');
      if (!response.ok) {
        throw new Error('Error de validación del proxy');
      }
      const data = await response.json();
      const steps = data.steps || 0;
      
      addLog(`[SISTEMA]: Biometría sincronizada. Se han registrado ${steps} pasos en el mundo real hoy.`, 'system');

      const stepsThousands = Math.floor(steps / 1000);
      if (stepsThousands > 0) {
        const gainedXp = stepsThousands * 10;
        const gainedGold = stepsThousands * 2;
        const hpRec = stepsThousands + (activeJob === 'budoka' ? 2 : 0);
        
        setXp(x => x + gainedXp);
        setGold(g => g + gainedGold);
        setHp(prev => Math.min(100, prev + hpRec));
        addLog(`[SISTEMA]: Recompensas biométricas otorgadas: +${gainedXp} XP, +${gainedGold} Oro, +${hpRec} HP.`, 'system');
      }

      // Check for daily step mission (id: 'd2' or title matching "pasos")
      setDailies(prev => {
        const stepMission = prev.find(m => m.title.toLowerCase().includes('paso') || m.desc.toLowerCase().includes('pasos'));
        if (stepMission && steps >= 6000) {
          // Trigger completion effect slightly later to let state settle
          setTimeout(() => handleCompleteMission(stepMission.id, stepMission.type), 1000);
        }
        return prev;
      });
      
      const prompt = `Kuro ha sincronizado sus datos biométricos reales con Google Fit. Registró ${steps} pasos exactos hoy. Haz una breve narrativa como Luna de su esfuerzo físico y otorga un comentario de apoyo.`;
      const aiResponse = await askLuna(prompt, 'health');
      addLog(aiResponse, 'system');
      
    } catch (error) {
      addLog("[ALERTA]: Ruido en la conexión con la Matriz Fit. El enlace falló.", 'system');
    }

    setIsProcessing(false);
  };

  const MissionCard = ({ m, colorClass }: { m: MissionData, colorClass: string }) => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`bg-[#0f111a] border-l-4 ${colorClass} p-3 sm:p-4 flex flex-col justify-between shadow-[0_2px_8px_rgba(0,0,0,0.4)] mb-3 group hover:bg-[#151824] transition-colors`}
    >
      <div className="mb-3">
        <div className="text-sm font-medium text-[#eaeaea] leading-tight">{m.title}</div>
        <div className="text-[11px] mt-1 text-gray-300 leading-relaxed">{m.desc}</div>
      </div>
      <div className="flex justify-between items-end mt-auto pt-3 border-t border-white/5">
        <div>
          <div className="text-[10px] text-yellow-500 font-bold tracking-wider">+{m.xp} XP | +{m.gold} G</div>
          <div className="text-[9px] text-gray-400 uppercase mt-0.5">Sube: {m.stat}</div>
        </div>
        <button 
          onClick={() => handleCompleteMission(m.id, m.type)} 
          className={`flex items-center justify-center w-8 h-8 rounded bg-black/40 border border-white/10 hover:bg-white/10 transition-colors shrink-0`}
          title="Completar"
          aria-label="Completar"
        >
          {m.type === 'Habito' ? <Plus size={16} className="text-blue-400" /> : <Check size={16} className="text-green-500" />}
        </button>
      </div>
    </motion.div>
  );

  const JobIcon = JOBS.find(j => j.id === activeJob)?.icon || User;
  const jobName = JOBS.find(j => j.id === activeJob)?.name || 'Aprendiz';

  return (
    <div className="min-h-screen p-2 md:p-6 lg:p-8 flex flex-col items-center relative overflow-hidden bg-[#050507] text-[#e0e0e0] font-sans">
      <div className="fixed inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(42, 82, 190, 0.8) 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }}></div>
      
      {showJobModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f111a] border border-[#2a52be] p-6 max-w-lg w-full shadow-[0_0_30px_rgba(42,82,190,0.5)]"
          >
            <h2 className="text-lg text-[#2a52be] uppercase tracking-widest font-light mb-4 border-b border-[#2a52be]/30 pb-2">Sistema de Trabajos (Tangledeep)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {JOBS.map(job => (
                <button 
                  key={job.id} 
                  onClick={() => { setActiveJob(job.id); setShowJobModal(false); addLog(`[SISTEMA]: Clase cambiada a ${job.name}.`, 'system'); }}
                  className={`p-3 text-left border flex items-center gap-3 transition-colors ${activeJob === job.id ? 'bg-[#2a52be]/20 border-[#2a52be]' : 'bg-white/5 border-white/10 hover:border-[#2a52be]/50'}`}
                >
                  <job.icon size={20} className={activeJob === job.id ? 'text-[#2a52be]' : 'text-gray-400'} />
                  <div>
                    <div className="text-sm font-bold text-white">{job.name}</div>
                    <div className="text-[9px] mt-1 leading-tight text-gray-300">{job.desc}</div>
                  </div>
                </button>
              ))}
            </div>
            <button onClick={() => setShowJobModal(false)} className="w-full py-2 bg-white/10 hover:bg-white/20 uppercase tracking-widest text-xs">Cerrar</button>
          </motion.div>
        </div>
      )}

      {showInventoryModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f111a] border border-[#2a52be] p-6 max-w-lg w-full shadow-[0_0_30px_rgba(42,82,190,0.5)]"
          >
            <h2 className="text-lg text-[#2a52be] uppercase tracking-widest font-light mb-4 border-b border-[#2a52be]/30 pb-2 flex items-center gap-2">
               <Package size={20} /> Inventario
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 max-h-[50vh] overflow-y-auto">
              {inventory.length === 0 ? (
                <div className="text-gray-500 text-sm col-span-full text-center py-4">Bolsa vacía. Completa misiones para encontrar objetos.</div>
              ) : (
                inventory.map(item => (
                  <div key={item.id} className="p-3 border border-white/10 bg-white/5 flex flex-col gap-2 relative group">
                    <div className="flex justify-between items-start">
                      <div className="font-bold text-white text-sm">{item.name}</div>
                      <div className="text-xs bg-[#2a52be]/30 px-1.5 py-0.5 rounded text-blue-300">x{item.quantity}</div>
                    </div>
                    <div className="text-[10px] text-gray-300 leading-tight">{item.desc}</div>
                    <button 
                      onClick={() => handleUseItem(item.id)}
                      className="mt-1 bg-[#2a52be]/20 hover:bg-[#2a52be]/40 text-blue-300 text-[10px] py-1 border border-[#2a52be]/50 uppercase tracking-widest transition-colors w-full"
                    >
                      Usar
                    </button>
                  </div>
                ))
              )}
            </div>
            <button onClick={() => setShowInventoryModal(false)} className="w-full py-2 bg-white/10 hover:bg-white/20 uppercase tracking-widest text-xs">Cerrar</button>
          </motion.div>
        </div>
      )}

      {showAchievementsModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f111a] border border-[#2a52be] p-6 max-w-lg w-full shadow-[0_0_30px_rgba(42,82,190,0.5)]"
          >
            <h2 className="text-lg text-[#2a52be] uppercase tracking-widest font-light mb-4 border-b border-[#2a52be]/30 pb-2 flex items-center gap-2">
               <Trophy size={20} /> Logros
            </h2>
            <div className="grid grid-cols-1 gap-3 mb-6 max-h-[50vh] overflow-y-auto pr-1">
              {achievements.map(ach => (
                <div key={ach.id} className={`p-3 border flex items-center gap-3 relative transition-all ${ach.unlocked ? 'bg-[#2a52be]/10 border-[#2a52be]/50' : 'bg-white/5 border-white/5 opacity-50 grayscale'}`}>
                  <div className="text-2xl w-10 text-center shrink-0">{ach.icon}</div>
                  <div>
                    <div className="font-bold text-white text-sm flex items-center gap-2">
                      {ach.name}
                      {ach.unlocked && <Check size={14} className="text-green-500" />}
                    </div>
                    <div className="text-[10px] text-gray-300 leading-tight mt-1">{ach.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setShowAchievementsModal(false)} className="w-full py-2 bg-white/10 hover:bg-white/20 uppercase tracking-widest text-xs">Cerrar</button>
          </motion.div>
        </div>
      )}

      {showStatsModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f111a] border border-[#2a52be] p-6 max-w-lg w-full shadow-[0_0_30px_rgba(42,82,190,0.5)]"
          >
            <h2 className="text-lg text-[#2a52be] uppercase tracking-widest font-light mb-4 border-b border-[#2a52be]/30 pb-2 flex items-center gap-2">
               <Activity size={20} /> Estadísticas de Kuro
            </h2>
            <div className="space-y-4 mb-6 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 border border-white/10 bg-white/5 relative group">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-red-400 uppercase tracking-widest text-xs flex items-center gap-1"><Swords size={12} /> Fuerza</span>
                    <span className="font-mono text-white text-base">{stats.fuerza + (activeJob === 'budoka' ? 1 : 0)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mb-1">Base: {stats.fuerza} {activeJob === 'budoka' && <span className="text-green-400">+1 (Budoka)</span>}</div>
                  <p className="text-[10px] text-[#a0a7b7] leading-tight">Determina el impacto en tareas físicas y tu salud máxima. Impulsa la motivación bruta.</p>
                </div>
                
                <div className="p-3 border border-white/10 bg-white/5 relative group">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-blue-400 uppercase tracking-widest text-xs flex items-center gap-1"><Brain size={12} /> Inteligencia</span>
                    <span className="font-mono text-white text-base">{stats.inteligencia + (activeJob === 'spellshaper' ? 1 : 0)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mb-1">Base: {stats.inteligencia} {activeJob === 'spellshaper' && <span className="text-green-400">+1 (Tejedor)</span>}</div>
                  <p className="text-[10px] text-[#a0a7b7] leading-tight">Capacidad lógica y de aprendizaje. Clave para tareas de Office, AutoCAD y programación.</p>
                </div>

                <div className="p-3 border border-white/10 bg-white/5 relative group">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-purple-400 uppercase tracking-widest text-xs flex items-center gap-1"><Shield size={12} /> Voluntad</span>
                    <span className="font-mono text-white text-base">{stats.voluntad + (activeJob === 'sword_dancer' ? 1 : 0)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mb-1">Base: {stats.voluntad} {activeJob === 'sword_dancer' && <span className="text-green-400">+1 (Bailarín)</span>}</div>
                  <p className="text-[10px] text-[#a0a7b7] leading-tight">Resistencia mental y control emocional. Esencial para mantener hábitos consistentes.</p>
                </div>

                <div className="p-3 border border-white/10 bg-white/5 relative group">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-emerald-400 uppercase tracking-widest text-xs flex items-center gap-1"><Target size={12} /> Percepción</span>
                    <span className="font-mono text-white text-base">{stats.percepcion + (activeJob === 'florancer' ? 1 : 0)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mb-1">Base: {stats.percepcion} {activeJob === 'florancer' && <span className="text-green-400">+1 (Floramántico)</span>}</div>
                  <p className="text-[10px] text-[#a0a7b7] leading-tight">Atención a los detalles y sensibilidad artística. Vital para el diseño y Photoshop.</p>
                </div>
              </div>
            </div>
            <button onClick={() => setShowStatsModal(false)} className="w-full py-2 bg-white/10 hover:bg-white/20 uppercase tracking-widest text-xs">Cerrar</button>
          </motion.div>
        </div>
      )}

      {/* Header - Sticky on mobile */}
      <header className="sticky top-0 z-50 bg-[#050507]/90 backdrop-blur border-b border-[#2a52be]/30 pb-3 pt-2 mb-6 max-w-[1600px] w-full flex flex-col sm:flex-row justify-between items-center sm:items-end gap-3 px-2">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative">
            <div className="w-14 h-14 bg-[#0f111a] border-2 border-[#2a52be] rounded-full flex flex-col items-center justify-center shadow-[0_0_15px_rgba(42,82,190,0.6)] overflow-hidden">
               <span className="text-[9px] uppercase opacity-70">LVL</span>
               <span className="text-xl font-bold leading-none">{level}</span>
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-blue-600 rounded-full border border-black flex items-center justify-center">
              <span className="text-[10px] font-bold">K</span>
            </div>
          </div>
          <div className="flex-grow">
            <h1 className="text-xl md:text-2xl font-light tracking-widest text-[#2a52be] uppercase drop-shadow-md">Kuro</h1>
            <div className="flex items-center gap-2 mt-1">
               <button onClick={() => setShowJobModal(true)} className="flex items-center gap-1 text-[10px] bg-[#2a52be]/20 border border-[#2a52be]/50 px-2 py-0.5 rounded text-blue-300 hover:bg-[#2a52be]/40 transition-colors uppercase mr-2">
                 <JobIcon size={12} /> {jobName}
               </button>
               <button onClick={() => setShowInventoryModal(true)} className="flex items-center gap-1 text-[10px] bg-[#2a52be]/20 border border-[#2a52be]/50 px-2 py-0.5 rounded text-blue-300 hover:bg-[#2a52be]/40 transition-colors uppercase mr-2 shrink-0">
                 <Package size={12} /> Bolsa ({inventory.reduce((acc, curr) => acc + curr.quantity, 0)})
               </button>
               <button onClick={() => setShowAchievementsModal(true)} className="flex items-center gap-1 text-[10px] bg-[#2a52be]/20 border border-[#2a52be]/50 px-2 py-0.5 rounded text-blue-300 hover:bg-[#2a52be]/40 transition-colors uppercase mr-2 shrink-0" title="Ver Logros">
                 <Trophy size={12} /> {achievements.filter(a => a.unlocked).length}/{achievements.length}
               </button>
               <button onClick={() => setShowStatsModal(true)} className="flex items-center gap-1 text-[10px] bg-[#2a52be]/20 border border-[#2a52be]/50 px-2 py-0.5 rounded text-blue-300 hover:bg-[#2a52be]/40 transition-colors uppercase mr-2 shrink-0" title="Ver Estadísticas">
                 <Activity size={12} /> Stats
               </button>
               <div className="flex items-center gap-1 text-[10px] font-mono shrink-0"><span className="text-yellow-500">ORO</span> {gold.toLocaleString()}</div>
               <div className="flex items-center gap-1 text-[10px] font-mono shrink-0"><span className="text-blue-400">XP</span> {xp.toLocaleString()}</div>
            </div>
          </div>
        </div>
        
        <div className="flex gap-4 w-full sm:w-auto mt-2 sm:mt-0">
          <div className="flex-grow sm:flex-grow-0 sm:w-32">
             <div className="flex justify-between text-[9px] uppercase mb-1 font-mono tracking-wider"><span className="text-red-400">Energía</span><span>{hp}/100</span></div>
             <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden"><div className="h-full bg-red-600 shadow-[0_0_5px_rgba(220,38,38,0.8)]" style={{ width: `${hp}%` }} /></div>
          </div>
          <div className="flex-grow sm:flex-grow-0 sm:w-32">
             <div className="flex justify-between text-[9px] uppercase mb-1 font-mono tracking-wider"><span className="text-purple-400">Voluntad</span><span>{mp}/100</span></div>
             <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden"><div className="h-full bg-purple-600 shadow-[0_0_5px_rgba(147,51,234,0.8)]" style={{ width: `${mp}%` }} /></div>
          </div>
        </div>
      </header>

      {/* Main Grid: Habitica Style */}
      <main className="w-full max-w-[1600px] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 flex-grow relative z-10">
        
        {/* Column 1: Hábitos */}
        <section className="flex flex-col h-[calc(100vh-14rem)] min-h-[400px]">
          <div className="flex justify-between items-center bg-[#10141f] border-t-2 border-blue-500 p-3 mb-3 shadow-md border-x border-white/5">
            <h2 className="text-xs font-bold tracking-widest uppercase flex items-center gap-2"><Zap size={14} className="text-blue-500"/> Hábitos</h2>
            <button onClick={() => handleRequestMissions('Habito')} disabled={isGeneratingMissions !== null} className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-1 rounded hover:bg-blue-500/40 transition-colors disabled:opacity-50">Pedir a Luna</button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
             <AnimatePresence>
                {habits.map(m => <MissionCard key={m.id} m={m} colorClass="border-blue-500" />)}
             </AnimatePresence>
             {habits.length === 0 && <div className="text-center p-6 text-sm text-[#a0a7b7]/50 font-mono">Sin hábitos activos.</div>}
          </div>
        </section>

        {/* Column 2: Diarias */}
        <section className="flex flex-col h-[calc(100vh-14rem)] min-h-[400px]">
          <div className="flex justify-between items-center bg-[#10141f] border-t-2 border-purple-500 p-3 mb-3 shadow-md border-x border-white/5">
            <h2 className="text-xs font-bold tracking-widest uppercase flex items-center gap-2"><Scroll size={14} className="text-purple-500"/> Diarias</h2>
            <button onClick={() => handleRequestMissions('Diaria')} disabled={isGeneratingMissions !== null} className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-1 rounded hover:bg-purple-500/40 transition-colors disabled:opacity-50">Pedir a Luna</button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
             <AnimatePresence>
                {dailies.map(m => <MissionCard key={m.id} m={m} colorClass="border-purple-500" />)}
             </AnimatePresence>
             {dailies.length === 0 && <div className="text-center p-6 text-sm text-[#a0a7b7]/50 font-mono">Todas las tareas diarias completadas.</div>}
          </div>
        </section>

        {/* Column 3: Pendientes */}
        <section className="flex flex-col h-[calc(100vh-14rem)] min-h-[400px]">
          <div className="flex justify-between items-center bg-[#1a1210] border-t-2 border-red-500 p-3 mb-3 shadow-md border-x border-white/5">
            <h2 className="text-xs font-bold tracking-widest uppercase flex items-center gap-2"><Target size={14} className="text-red-500"/> Pendientes</h2>
            <button onClick={() => handleRequestMissions('Pendiente')} disabled={isGeneratingMissions !== null} className="text-[10px] bg-red-500/20 text-red-300 px-2 py-1 rounded hover:bg-red-500/40 transition-colors disabled:opacity-50">Pedir a Luna</button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
             <AnimatePresence>
                {todos.map(m => <MissionCard key={m.id} m={m} colorClass="border-red-500" />)}
             </AnimatePresence>
             {todos.length === 0 && <div className="text-center p-6 text-sm text-[#a0a7b7]/50 font-mono">No hay tareas pendientes.</div>}
          </div>
        </section>

        {/* Column 4: Interfaz de Luna & Logs */}
        <section className="flex flex-col h-[calc(100vh-14rem)] min-h-[600px] xl:min-h-[400px]">
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 mb-4">
             <button onClick={handleLocationPing} disabled={isProcessing} className="bg-[#0f111a] border border-[#2a52be]/30 p-2 text-[9px] uppercase tracking-widest flex flex-col items-center justify-center gap-1 hover:bg-[#1a233a] transition-colors disabled:opacity-50 group">
                <Radar size={16} className="text-[#2a52be] group-hover:animate-ping" /> Radar Terreno
             </button>
             <button onClick={handleHealthSync} disabled={isProcessing} className="bg-[#0f111a] border border-[#2a52be]/30 p-2 text-[9px] uppercase tracking-widest flex flex-col items-center justify-center gap-1 hover:bg-[#1a233a] transition-colors disabled:opacity-50 group">
                <Activity size={16} className={`${isGoogleConnected ? 'text-green-500' : 'text-gray-500'} group-hover:scale-110 transition-transform`} /> 
                {isGoogleConnected ? 'Sync Biometría' : 'Conectar Fit'}
             </button>
          </div>

          <div className="bg-[#0a0c10] border border-[#2a52be]/20 flex-1 flex flex-col shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden">
             <div className="bg-[#121624] border-b border-[#2a52be]/30 p-3 flex justify-between items-center">
                <h3 className="text-[10px] uppercase tracking-widest text-[#2a52be] font-bold"><Terminal size={12} className="inline mr-1"/> Enlace Neural: LUNA</h3>
                <span className="text-[9px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono">ONLINE</span>
             </div>
             
             {/* Dynamic Stats Mini-Panel */}
             <div className="grid grid-cols-4 gap-px bg-white/5 border-b border-[#2a52be]/20">
               <div className="bg-[#0a0c10] p-2 text-center text-[9px] uppercase">
                 <div className="text-gray-500 mb-0.5">Fuer</div>
                 <div className="font-mono text-red-400">{stats.fuerza}</div>
               </div>
               <div className="bg-[#0a0c10] p-2 text-center text-[9px] uppercase">
                 <div className="text-gray-500 mb-0.5">Inte</div>
                 <div className="font-mono text-blue-400">{stats.inteligencia}</div>
               </div>
               <div className="bg-[#0a0c10] p-2 text-center text-[9px] uppercase">
                 <div className="text-gray-500 mb-0.5">Volu</div>
                 <div className="font-mono text-purple-400">{stats.voluntad}</div>
               </div>
               <div className="bg-[#0a0c10] p-2 text-center text-[9px] uppercase">
                 <div className="text-gray-500 mb-0.5">Perc</div>
                 <div className="font-mono text-yellow-400">{stats.percepcion}</div>
               </div>
             </div>

             <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                {logs.map((log) => (
                  <div key={log.id} className={`text-sm font-mono leading-relaxed p-2 rounded-sm border-l-2 ${log.type === 'user' ? 'border-[#a0a7b7]/30 bg-white/5 text-[#a0a7b7]' : 'border-[#2a52be] bg-[#2a52be]/10 text-blue-100'}`}>
                    <div className="text-[8px] uppercase tracking-widest opacity-50 mb-1">{log.type === 'user' ? 'Kuro' : 'Sistema'}</div>
                    <div className="whitespace-pre-wrap">{log.text}</div>
                  </div>
                ))}
                {isProcessing && (
                  <div className="text-sm font-mono p-2 border-l-2 border-[#2a52be]/50 bg-[#2a52be]/5 text-blue-100/50 animate-pulse">
                    Procesando señal...
                  </div>
                )}
                {isGeneratingMissions && (
                  <div className="text-xs font-mono p-2 border border-dashed border-blue-500/50 text-blue-400 animate-pulse text-center">
                    Luna está escaneando el éter por nuevas misiones tipo {isGeneratingMissions}...
                  </div>
                )}
                <div ref={logsEndRef} className="h-1" />
             </div>

             <div className="p-2 bg-[#121624] border-t border-[#2a52be]/20">
                <div className="flex gap-2">
                  <textarea
                    value={diaryInput}
                    onChange={(e) => setDiaryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleDiarySubmit();
                      }
                    }}
                    placeholder="Diario de Anclaje..."
                    className="flex-grow bg-[#050507] text-[#e0e0e0] border border-[#2a52be]/30 focus:border-[#2a52be] outline-none p-2 text-xs font-mono resize-none h-[40px] custom-scrollbar"
                  />
                  <button 
                    onClick={handleDiarySubmit}
                    disabled={!diaryInput.trim() || isProcessing}
                    className="bg-[#2a52be]/20 text-[#2a52be] border border-[#2a52be]/50 w-10 flex items-center justify-center hover:bg-[#2a52be]/40 transition-colors disabled:opacity-30 disabled:cursor-not-allowed group"
                    aria-label="Enviar mensaje al diario"
                  >
                    <Send size={14} className="group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
             </div>
          </div>
        </section>

      </main>

    </div>
  );
}
