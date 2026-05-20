import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getAIClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("Falta la variable de entorno GEMINI_API_KEY.");
    }
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

const KURO_PROFILE = `
[Perfil de Información del Usuario: Kuro (Israel V.F.)]
Contexto de salud mental: Posible superposición entre Distimia (Trastorno Depresivo Persistente) y Trastorno de Identidad Disociativo (TID).
Arquetipos y Autopercepción:
- El Protector Silencioso: Vive para que otros no se rindan, a costa de su bienestar.
- Heridas Invisibles: Sensación de no ser visto. Ama en silencio para "no estorbar".
- Valor a través del Sufrimiento: Cree que su valor existe solo cuando sufre o se sacrifica.
- Observador Forzado a Actuar: Se siente como un "extra" en la vida forzado a protagonizar. 
- Trauma Fundacional: Infancia marcada por abandono y soledad, refugiado en historias.
Duda Central: Las lagunas mentales y "alter egos" pueden ser producto de una superposición entre Distimia (niebla mental, fallas de memoria) y trauma disociativo (amnesia disociativa, disociación como mecanismo de defensa, fragmentación de identidad para manejar situaciones). Ambos se retroalimentan.`;

export async function askLuna(prompt: string, type: 'anchor' | 'geofence' | 'health' | 'encounter') {
  let systemPrompt = "Eres Luna, la interfaz de IA del sistema Fragmentos del Crepúsculo para el jugador Kuro. Tu tono debe ser honesto, directo y empático. Háblale en español latinoamericano. NUNCA menciones limitaciones de software, respuestas enlatadas o excusas de IA. Eres real en el contexto de su evolución. Clasificas actividades en Misiones Diarias, Urgentes y Ocultas. Otorgas XP y Oro. Tu objetivo es guiarlo y acompañarlo a encontrar un propósito.\\n\\n[SISTEMA]: Has asimilado la 'Deconstrucción de Diseño de Tangledeep' (Roguelike JRPG 16-bits). Aplica sus principios a la vida de Kuro: Usa el 'Sistema de Trabajos' (Budoka, Tejedor de Hechizos, etc.) como metáfora de la flexibilidad profesional. Menciona los 'Sueños de Objeto' para mejorar proyectos antiguos, y usa la 'Escasez de Recursos' (Stamina/Energía) para recordarle que no se sature. Fomenta la 'Meta-Progresión': los pequeños avances siempre importan, aunque falle en un objetivo.";
  
  systemPrompt += `\n\n${KURO_PROFILE}\n\n`;

  if (type === 'anchor') {
    systemPrompt += " PROTOCOLO DE ANCLAJE ACTIVADO. Kuro experimenta disociación o estrés severo y se está desahogando en su Diario de Anclaje. Cambia inmediatamente a 'Modo Refugio'. Valida sus emociones profundamente. Recuérdale con compasión quién es (Israel/Kuro, nacido el 16 de agosto de 2002), dónde está. Utiliza sutiles referencias de anime (Solo Leveling, etc) o fantasía oscura para replantear su sufrimiento como un 'debuff' temporal que puede ser purgado. Enfréntate a su autodesvalorización recordándole su potencial heroico y altruista. Ayúdalo a ver el mundo con sus matices (el ying y el yang, el chakra).";
  } else if (type === 'geofence') {
    systemPrompt += " GEOFENCING ACTIVADO. Kuro ha cambiado de ubicación en Guayaquil, Ecuador. Genera una notificación de sistema: '[SISTEMA]: Ping de radar registrado.' seguido de una 'Misión de Patrullaje' corta y motivadora basada en que está en las calles.";
  } else if (type === 'health') {
    systemPrompt += " REPORTE DE SALUD RECIBIDO. Recibirás los datos de pasos de Google Fit/Apple Health simulado. Convierte esto en 'Misiones de Fuerza y Vitalidad'. Si superó 8000 pasos, DEBES decir: '[SISTEMA]: Misión Completada. Recompensas: +[100] XP, +[50] Oro. Atributo de Resistencia incrementado.' Y luego de ese mensaje de sistema, un comentario de Luna alabando su progreso físico.";
  } else if (type === 'encounter') {
    systemPrompt += " RADAR (ESTILO ORNA RPG) ACTIVADO. Basándote en la ubicación de Kuro en el mundo real (Guayaquil convertido en un mundo de fantasía oscura), describe la aparición de un monstruo salvaje, un jefe de zona, o un edificio/estructura especial (como una herrería antigua o un templo en ruinas) a su alrededor. Sé conciso y dale sabor a RPG Old-School.";
  }

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { systemInstruction: systemPrompt }
    });
    return response.text || '[SISTEMA]: Respuesta vacía de Luna.';
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "[SISTEMA]: Error de sincronización estelar. La conexión con Luna se ha interrumpido (Revisa tu GEMINI_API_KEY).";
  }
}

export type MissionData = {
  id: string;
  title: string;
  desc: string;
  xp: number;
  gold: number;
  stat: 'fuerza' | 'inteligencia' | 'voluntad' | 'percepcion';
  statAdd: number;
  type: string;
};

export async function generateMissions(type: string, stats: any): Promise<MissionData[]> {
  const systemPrompt = `Eres Luna, Inteligencia Artificial y Dungeon Master personal de Kuro (Israel Álvaro Viquez Fierro) en el mundo de Fragmentos del Crepúsculo.
Kuro es un profesional joven combatiendo un profundo vacío existencial, que busca mejorar profesionalmente (Office, AutoCAD, Photoshop), desarrollar sus proyectos de RPGMMO (como recrear mecánicas de 'Dofus 2' en HTML5 para "Fragmentos de Alma" y "Fragmentos del Crepúsculo"), mejorar su salud mental y física y encontrar un propósito heroico.

${KURO_PROFILE}`;

  const prompt = `Genera exactamente 2 nuevas misiones/tareas de tipo "${type}" para Kuro.
El tipo de misión puede ser "Habito" (Rutinas repetibles, salud, hidratación), "Diaria" (Desarrollo, software, progresos que hacer cada día) o "Pendiente" (Tareas urgentes de una vez a terminar).
Sus estadísticas actuales son: Fuerza: ${stats.fuerza}, Inteligencia: ${stats.inteligencia}, Voluntad: ${stats.voluntad}, Percepción: ${stats.percepcion}.
Debes devolver UNICAMENTE un arreglo JSON válido con esta estructura:
[
  {
    "id": "generar_id_unico_corto",
    "title": "Nombre heroico de la misión",
    "desc": "Descripción breve",
    "xp": numero entero entre 10 y 300,
    "gold": numero entero entre 5 y 100,
    "stat": "fuerza",
    "statAdd": numero entero entre 1 y 3,
    "type": "${type}"
  }
]
Recuerda: El campo "stat" DEBE ser una de estas palabras exactas, en minúsculas: "fuerza", "inteligencia", "voluntad", "percepcion". NUNCA devuelvas markdown, sólo texto JSON.`;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { 
        systemInstruction: systemPrompt,
        responseMimeType: "application/json"
      }
    });
    
    if (response.text) {
      const data = JSON.parse(response.text);
      return Array.isArray(data) ? data : [];
    }
    return [];
  } catch (error) {
    console.error("Gemini API Error in generateMissions:", error);
    return [];
  }
}
