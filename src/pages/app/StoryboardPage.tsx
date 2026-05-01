import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus, X, Sparkles, Upload, Trash2, Camera, Loader2,
  ChevronDown, ChevronRight, Sun, Zap, Eye, RefreshCw, Check
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useTrial } from '../../lib/useTrial';
import { TrialBadge } from '../../components/TrialBadge';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37'; const CYAN = '#1AD8D6'; const VOID = '#03050F'; const SNOW = '#E8EAFF';

// ─── Constants ────────────────────────────────────────────────────────────────
const SHOT_TYPES = [
  { v:'ECU',label:'Extreme Close-Up',hint:'Eyes, hands, object detail' },
  { v:'CU', label:'Close-Up',        hint:'Face, emotion, reaction' },
  { v:'MCU',label:'Medium Close-Up', hint:'Chest up, dialogue' },
  { v:'MS', label:'Medium Shot',     hint:'Waist up, action + talk' },
  { v:'MWS',label:'Medium Wide',     hint:'Full body + environment' },
  { v:'WS', label:'Wide Shot',       hint:'Full scene, character small' },
  { v:'EWS',label:'Extreme Wide',    hint:'Landscape, epic scale' },
  { v:'OTS',label:'Over Shoulder',   hint:'Conversation, relationship' },
  { v:'POV',label:'Point of View',   hint:'Character\'s eyes' },
  { v:'TWO',label:'Two Shot',        hint:'Both characters visible' },
  { v:'INS',label:'Insert',          hint:'Object detail, reaction shot' },
];
const ANGLES = [
  { v:'eye_level', label:'Eye Level',  hint:'Neutral, natural' },
  { v:'low',       label:'Low Angle',  hint:'Power, heroic, menace' },
  { v:'high',      label:'High Angle', hint:'Vulnerable, small, weak' },
  { v:'dutch',     label:'Dutch Tilt', hint:'Unease, psychological' },
  { v:'birds_eye', label:"Bird's Eye", hint:'God view, isolation' },
  { v:'worms_eye', label:"Worm's Eye", hint:'Extreme dominance' },
  { v:'overhead',  label:'Overhead',   hint:'Abstract, choreography' },
];
const MOVEMENTS = [
  { v:'static',    label:'Static',      hint:'Stable, composed' },
  { v:'pan',       label:'Pan',         hint:'Follow action L/R' },
  { v:'tilt',      label:'Tilt',        hint:'Follow action up/down' },
  { v:'dolly_in',  label:'Dolly In',    hint:'Intimacy, reveal' },
  { v:'dolly_out', label:'Dolly Out',   hint:'Isolation, goodbye' },
  { v:'dolly_zoom',label:'Dolly Zoom',  hint:'Vertigo, shock' },
  { v:'tracking',  label:'Tracking',    hint:'Follow character' },
  { v:'handheld',  label:'Handheld',    hint:'Urgency, documentary' },
  { v:'crane',     label:'Crane/Jib',   hint:'Grand reveal, God view' },
  { v:'steadicam', label:'Steadicam',   hint:'Fluid follow, dreamlike' },
  { v:'aerial',    label:'Aerial',      hint:'Scope, geography' },
];
const LENSES = [14,18,24,28,35,50,85,100,135,200];
const LIGHT_TYPES = ['Natural','Golden Hour','Magic Hour','Three-Point','High-Key','Low-Key','Silhouette','Practical','Neon/Urban','Moonlight','Firelight','Motivated'];
const LIGHT_TEMPS = [
  { v:'warm',    label:'Warm',    color:'#FF8C42', hint:'3200K — Golden, intimate' },
  { v:'neutral', label:'Neutral', color:'#E8EAFF', hint:'5600K — Daylight, natural' },
  { v:'cool',    label:'Cool',    color:'#7EC8E3', hint:'7500K — Cold, clinical' },
  { v:'mixed',   label:'Mixed',   color:'linear-gradient(90deg,#FF8C42,#7EC8E3)', hint:'Contrast tension' },
];
const DELIVERY_STYLES = ['Conversational','Whispered','Shouted','Emotional','Monologue','Voice-Over','Internal','Comedic','Dramatic'];
const EMOTIONS = ['Neutral','Angry','Fearful','Joyful','Sad','Surprised','Disgusted','Tense','Tender','Conflicted'];

interface VaultPhoto { id:string; display_name:string; public_url:string|null; cref_prompt:string|null; face_description:string|null; is_primary:boolean; }
interface Frame {
  id:string; project_id:string; user_id:string; track:string;
  scene_number:number; shot_number:number;
  shot_type:string; camera_angle:string; lens_mm:number; camera_movement:string;
  dialogue:string|null; scene_context:string|null;
  lighting_setup:{ type?:string; color_temp?:string; mood?:string; key_direction?:string }|null;
  delivery_style:{ style?:string; emotion?:string; notes?:string }|null;
  character_refs:string[]|null; cref_prompt:string|null;
  image_url:string|null; prompt:string|null;
  notes:string|null; order_index:number; generation_status:string;
}
const defLighting = { type:'Natural', color_temp:'neutral', mood:'', key_direction:'45° front-left' };
const defDelivery = { style:'Conversational', emotion:'Neutral', notes:'' };
const defForm = { scene_number:'1', shot_number:'1', track:'master', shot_type:'MS', camera_angle:'eye_level', lens_mm:50, camera_movement:'static', dialogue:'', scene_context:'', lighting_setup:defLighting, delivery_style:defDelivery, character_refs:[] as string[], prompt:'', notes:'' };

// ─── AI Suggest ───────────────────────────────────────────────────────────────
async function aiSuggestFromDialogue(dialogue: string, sceneContext: string, characters: string[]): Promise<Partial<typeof defForm> | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const systemPrompt = `You are a cinematographer and director of photography. Based on scene dialogue and context, suggest the perfect camera setup and lighting. 
Return ONLY valid JSON, no markdown, no explanation:
{
  "shot_type": "ECU|CU|MCU|MS|MWS|WS|EWS|OTS|POV|TWO|INS",
  "camera_angle": "eye_level|low|high|dutch|birds_eye|worms_eye|overhead",
  "lens_mm": number (14-200),
  "camera_movement": "static|pan|tilt|dolly_in|dolly_out|dolly_zoom|tracking|handheld|crane|steadicam|aerial",
  "lighting_type": "Natural|Golden Hour|Three-Point|High-Key|Low-Key|Silhouette|Practical|Neon/Urban|Moonlight|Firelight",
  "lighting_temp": "warm|neutral|cool|mixed",
  "lighting_mood": "string describing atmosphere",
  "delivery_style": "Conversational|Whispered|Shouted|Emotional|Monologue|Voice-Over|Internal|Comedic|Dramatic",
  "delivery_emotion": "Neutral|Angry|Fearful|Joyful|Sad|Surprised|Disgusted|Tense|Tender|Conflicted",
  "delivery_notes": "brief note on how to perform",
  "reason": "one-sentence explanation of choices"
}`;
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session?.access_token}`,
        'apikey': (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
      },
      body: JSON.stringify({
        action: 'shot_suggest',
        prompt: `${systemPrompt}

DIALOGUE:
"${dialogue}"

SCENE CONTEXT: ${sceneContext || 'No additional context.'}
CHARACTERS IN SCENE: ${characters.join(', ') || 'Unknown'}`,
      }),
    });
    const data = await res.json();
    if (data.error) return null;
    const text = data.result?.text ?? '{}';
    return JSON.parse(text.replace(/```json?|```/g, '').trim()) as any;
  } catch { return null; }
}

// ─── Shot thumbnail diagram ───────────────────────────────────────────────────
function ShotDiagram({ shotType, angle }: { shotType:string; angle:string }) {
  const diagrams: Record<string,string> = {
    ECU:'👁',CU:'😐',MCU:'🙂',MS:'🧍',MWS:'🚶',WS:'🌄',EWS:'🌏',OTS:'👥',POV:'👁️',TWO:'👫',INS:'🔍',
  };
  const angleTip: Record<string,string> = {
    eye_level:'→',low:'↗',high:'↘',dutch:'↗↙',birds_eye:'↓',worms_eye:'↑',overhead:'⬇',
  };
  return (
    <div style={{ display:'flex',alignItems:'center',gap:8 }}>
      <div style={{ width:36,height:36,borderRadius:8,background:'rgba(212,175,55,0.1)',border:'1px solid rgba(212,175,55,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18 }}>
        {diagrams[shotType] ?? '🎬'}
      </div>
      <div>
        <div style={{ fontSize:11,color:GOLD,fontWeight:600 }}>{shotType} — {SHOT_TYPES.find(s=>s.v===shotType)?.label}</div>
        <div style={{ fontSize:10,color:'rgba(232,234,255,0.45)' }}>{ANGLES.find(a=>a.v===angle)?.hint} {angleTip[angle]}</div>
      </div>
    </div>
  );
}

// ─── Character Ref Selector ───────────────────────────────────────────────────
function CharacterPicker({ vault, selected, onChange, dialogue }: {
  vault:VaultPhoto[]; selected:string[]; onChange:(ids:string[])=>void; dialogue:string;
}) {
  const autoDetect = () => {
    const lower = dialogue.toLowerCase();
    const detected = vault.filter(p => lower.includes(p.display_name.toLowerCase())).map(p=>p.id);
    const merged = Array.from(new Set([...selected,...detected]));
    if (merged.length > selected.length) onChange(merged);
  };
  return (
    <div>
      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8 }}>
        <span style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.45)',textTransform:'uppercase',letterSpacing:'0.07em' }}>Characters In Frame</span>
        {dialogue && vault.length > 0 && (
          <button onClick={autoDetect} style={{ fontSize:10,padding:'2px 8px',borderRadius:5,background:'rgba(212,175,55,0.1)',border:'1px solid rgba(212,175,55,0.2)',color:GOLD,cursor:'pointer' }}>
            ✨ Auto-detect from dialogue
          </button>
        )}
      </div>
      {vault.length === 0 ? (
        <p style={{ fontSize:12,color:'rgba(232,234,255,0.25)',fontStyle:'italic' }}>No characters in Actress Vault for this project. Add via Settings → Vault.</p>
      ) : (
        <div style={{ display:'flex',flexWrap:'wrap',gap:6 }}>
          {vault.map(p => {
            const active = selected.includes(p.id);
            return (
              <button key={p.id} onClick={() => onChange(active ? selected.filter(id=>id!==p.id) : [...selected,p.id])}
                style={{ display:'flex',alignItems:'center',gap:7,padding:'5px 10px',borderRadius:10,background:active?'rgba(212,175,55,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${active?'rgba(212,175,55,0.35)':'rgba(255,255,255,0.08)'}`,cursor:'pointer',transition:'all 0.15s' }}>
                {p.public_url ? (
                  <img src={p.public_url} alt={p.display_name} style={{ width:24,height:24,borderRadius:'50%',objectFit:'cover',border:`2px solid ${active?GOLD:'transparent'}` }} />
                ) : (
                  <div style={{ width:24,height:24,borderRadius:'50%',background:'rgba(212,175,55,0.15)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:GOLD,fontWeight:700 }}>
                    {p.display_name[0]?.toUpperCase()}
                  </div>
                )}
                <span style={{ fontSize:12,color:active?GOLD:'rgba(232,234,255,0.6)',fontWeight:active?600:400 }}>{p.display_name}</span>
                {active && <Check size={11} style={{ color:GOLD }} />}
              </button>
            );
          })}
        </div>
      )}
      {selected.length > 0 && (
        <div style={{ marginTop:10,padding:'8px 10px',borderRadius:8,background:'rgba(212,175,55,0.05)',border:'1px solid rgba(212,175,55,0.1)' }}>
          <p style={{ fontSize:10,color:'rgba(232,234,255,0.35)',marginBottom:4,textTransform:'uppercase',letterSpacing:'0.06em' }}>--cref Auto-Builder</p>
          <p style={{ fontSize:10,fontFamily:'"JetBrains Mono",monospace',color:'rgba(232,234,255,0.5)',lineHeight:1.6,wordBreak:'break-all' }}>
            {selected.map(id=>{const p=vault.find(v=>v.id===id);return p?.cref_prompt||`${p?.display_name} --cref ${p?.public_url||''}`}).join(' ')}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Frame Card ───────────────────────────────────────────────────────────────
function FrameCard({ frame, vault, active, onClick, onDelete, uploading, onUpload }: {
  frame:Frame; vault:VaultPhoto[]; active:boolean; onClick:()=>void;
  onDelete:()=>void; uploading:boolean; onUpload:(f:File)=>void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const refs = (frame.character_refs||[]).map(id=>vault.find(v=>v.id===id)).filter(Boolean) as VaultPhoto[];
  const delivery = frame.delivery_style;
  const lighting = frame.lighting_setup;
  const tempColor = LIGHT_TEMPS.find(t=>t.v===lighting?.color_temp)?.color ?? SNOW;

  return (
    <div onClick={onClick} style={{ background:active?'rgba(212,175,55,0.06)':'rgba(10,10,18,0.7)',borderRadius:12,border:`1px solid ${active?'rgba(212,175,55,0.4)':'rgba(255,255,255,0.06)'}`,overflow:'hidden',cursor:'pointer',transition:'all 0.15s',position:'relative' }}>
      {/* Image area */}
      <div style={{ position:'relative',aspectRatio:'16/9',background:active?'rgba(212,175,55,0.05)':'rgba(26,26,34,0.8)',overflow:'hidden' }}>
        {frame.image_url ? (
          <img src={frame.image_url} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }} />
        ) : (
          <div style={{ width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:4 }}>
            {/* Character ref thumbnails */}
            {refs.length > 0 ? (
              <div style={{ display:'flex',gap:4,marginBottom:4 }}>
                {refs.slice(0,3).map(p=>(
                  <img key={p.id} src={p.public_url!} alt={p.display_name} style={{ width:32,height:32,borderRadius:'50%',objectFit:'cover',border:'2px solid rgba(212,175,55,0.4)' }} />
                ))}
              </div>
            ) : (
              <Camera size={18} style={{ color:'rgba(255,255,255,0.15)' }} />
            )}
            <span style={{ fontSize:9,color:'rgba(232,234,255,0.2)',textTransform:'uppercase',letterSpacing:'0.08em' }}>S{frame.scene_number} · Shot {frame.shot_number}</span>
          </div>
        )}
        {/* Overlays */}
        <div style={{ position:'absolute',top:6,left:6,background:'rgba(0,0,0,0.7)',borderRadius:4,padding:'2px 6px',fontSize:10,fontWeight:700,color:GOLD }}>{frame.shot_type}</div>
        <div style={{ position:'absolute',top:6,right:6,background:frame.track==='master'?'rgba(212,175,55,0.25)':'rgba(26,216,214,0.2)',borderRadius:4,padding:'2px 6px',fontSize:9,fontWeight:700,color:frame.track==='master'?GOLD:CYAN,textTransform:'uppercase' }}>{frame.track}</div>
        {lighting?.color_temp && <div style={{ position:'absolute',bottom:6,left:6,width:10,height:10,borderRadius:'50%',background:tempColor,border:'1px solid rgba(255,255,255,0.3)',boxShadow:`0 0 6px ${tempColor}` }} />}
        <input ref={fileRef} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)onUpload(f);e.target.value='';}} style={{ display:'none' }} />
        <button onClick={e=>{e.stopPropagation();fileRef.current?.click();}} disabled={uploading} style={{ position:'absolute',bottom:6,right:6,background:'rgba(0,0,0,0.65)',border:'1px solid rgba(255,255,255,0.12)',borderRadius:5,padding:'3px 7px',color:'rgba(232,234,255,0.6)',fontSize:10,cursor:'pointer',display:'flex',alignItems:'center',gap:3 }}>
          {uploading?<Loader2 size={9} className="animate-spin"/>:<Upload size={9}/>} {uploading?'…':'img'}
        </button>
      </div>

      {/* Footer */}
      <div style={{ padding:'8px 10px' }}>
        <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:4 }}>
          <span style={{ fontSize:11,fontWeight:700,color:GOLD }}>S{frame.scene_number} · #{frame.shot_number}</span>
          <div style={{ display:'flex',gap:4 }}>
            <span style={{ fontSize:9,color:'rgba(232,234,255,0.4)' }}>{frame.lens_mm}mm</span>
            {delivery?.emotion && <span style={{ fontSize:9,padding:'1px 5px',borderRadius:3,background:'rgba(255,255,255,0.06)',color:'rgba(232,234,255,0.4)' }}>{delivery.emotion}</span>}
          </div>
        </div>
        {frame.dialogue && <p style={{ fontSize:10,color:'rgba(232,234,255,0.5)',lineHeight:1.4,overflow:'hidden',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',fontStyle:'italic',margin:'0 0 4px' }}>"{frame.dialogue.slice(0,80)}{frame.dialogue.length>80?'…':''}"</p>}
        {refs.length > 0 && (
          <div style={{ display:'flex',gap:3,marginTop:3 }}>
            {refs.slice(0,4).map(p=>(
              <img key={p.id} src={p.public_url!} alt={p.display_name} title={p.display_name} style={{ width:18,height:18,borderRadius:'50%',objectFit:'cover',border:'1px solid rgba(212,175,55,0.3)' }} />
            ))}
            {refs.length>4 && <span style={{ fontSize:9,color:'rgba(232,234,255,0.35)',paddingLeft:2,alignSelf:'center' }}>+{refs.length-4}</span>}
          </div>
        )}
        <button onClick={e=>{e.stopPropagation();onDelete();}} style={{ position:'absolute',bottom:8,right:8,background:'transparent',border:'none',color:'rgba(255,100,72,0.35)',cursor:'pointer',padding:'2px' }}><Trash2 size={11}/></button>
      </div>
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function DetailPanel({ frame, vault, onChange, onClose, onAISuggest, suggesting }: {
  frame:Frame; vault:VaultPhoto[]; onChange:(updates:Partial<Frame>)=>void;
  onClose:()=>void; onAISuggest:()=>void; suggesting:boolean;
}) {
  const lighting = frame.lighting_setup ?? defLighting;
  const delivery = frame.delivery_style ?? defDelivery;
  const sel = (key:string, value:string, label:string, hint?:string, active?:boolean) => (
    <button onClick={()=>void 0} title={hint} style={{ padding:'4px 8px',borderRadius:5,fontSize:11,background:active?'rgba(212,175,55,0.15)':'rgba(255,255,255,0.04)',border:`1px solid ${active?'rgba(212,175,55,0.3)':'rgba(255,255,255,0.08)'}`,color:active?GOLD:'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:active?600:400 }}>
      {label}
    </button>
  );
  const inp = { background:'rgba(26,26,40,0.8)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:6,padding:'7px 10px',color:SNOW,fontSize:12,outline:'none',width:'100%',fontFamily:'inherit' };
  const label = (txt:string) => <div style={{ fontSize:10,fontWeight:600,color:'rgba(232,234,255,0.4)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:5,marginTop:12 }}>{txt}</div>;

  return (
    <div style={{ width:310,flexShrink:0,borderLeft:'1px solid rgba(212,175,55,0.1)',background:'rgba(5,5,14,0.95)',display:'flex',flexDirection:'column',overflow:'hidden' }}>
      <div style={{ padding:'10px 14px',borderBottom:'1px solid rgba(212,175,55,0.08)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
        <div>
          <span style={{ fontSize:13,fontWeight:700,color:GOLD }}>Scene {frame.scene_number} · Shot {frame.shot_number}</span>
          <span style={{ fontSize:11,color:'rgba(232,234,255,0.35)',marginLeft:8 }}>{frame.track}</span>
        </div>
        <button onClick={onClose} style={{ background:'none',border:'none',color:'rgba(232,234,255,0.35)',cursor:'pointer' }}><X size={14}/></button>
      </div>

      <div style={{ flex:1,overflowY:'auto',padding:'10px 14px' }}>
        {/* Frame image */}
        {frame.image_url && <img src={frame.image_url} alt="" style={{ width:'100%',borderRadius:8,marginBottom:8,aspectRatio:'16/9',objectFit:'cover' }} />}

        {/* Shot diagram */}
        <ShotDiagram shotType={frame.shot_type} angle={frame.camera_angle} />

        {/* Dialogue */}
        {label('Dialogue / Scene Text')}
        <div style={{ position:'relative' }}>
          <textarea value={frame.dialogue??''} onChange={e=>onChange({dialogue:e.target.value})} rows={3} placeholder='Paste character dialogue or scene description here…' style={{ ...inp as React.CSSProperties,resize:'vertical',lineHeight:1.6 }} />
          <button onClick={onAISuggest} disabled={suggesting||!(frame.dialogue||'').trim()} title="Auto-suggest camera, lighting, delivery from dialogue"
            style={{ position:'absolute',bottom:6,right:6,display:'flex',alignItems:'center',gap:4,padding:'4px 10px',borderRadius:6,background:suggesting?'rgba(212,175,55,0.2)':GOLD,border:'none',color:suggesting?GOLD:VOID,fontSize:11,fontWeight:600,cursor:suggesting||!(frame.dialogue||'').trim()?'default':'pointer' }}>
            {suggesting?<Loader2 size={10} className="animate-spin"/>:<Sparkles size={10}/>}
            {suggesting?'Suggesting…':'AI Suggest'}
          </button>
        </div>
        <p style={{ fontSize:10,color:'rgba(232,234,255,0.25)',marginTop:3 }}>AI will suggest shot type, angle, lens, lighting & delivery based on the dialogue above.</p>

        {/* Scene context */}
        {label('Scene Context (Optional)')}
        <input value={frame.scene_context??''} onChange={e=>onChange({scene_context:e.target.value})} placeholder="e.g. Tense confrontation, forest at night" style={inp as React.CSSProperties} />

        {/* Camera Setup */}
        {label('Shot Type')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
          {SHOT_TYPES.map(s=>(
            <button key={s.v} onClick={()=>onChange({shot_type:s.v})} title={s.hint}
              style={{ padding:'4px 8px',borderRadius:5,fontSize:11,background:frame.shot_type===s.v?'rgba(212,175,55,0.15)':'rgba(255,255,255,0.04)',border:`1px solid ${frame.shot_type===s.v?'rgba(212,175,55,0.4)':'rgba(255,255,255,0.07)'}`,color:frame.shot_type===s.v?GOLD:'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:frame.shot_type===s.v?700:400 }}>
              {s.v}
            </button>
          ))}
        </div>
        <p style={{ fontSize:10,color:'rgba(232,234,255,0.3)',marginTop:3 }}>{SHOT_TYPES.find(s=>s.v===frame.shot_type)?.hint}</p>

        {label('Camera Angle')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
          {ANGLES.map(a=>(
            <button key={a.v} onClick={()=>onChange({camera_angle:a.v})} title={a.hint}
              style={{ padding:'4px 8px',borderRadius:5,fontSize:11,background:frame.camera_angle===a.v?'rgba(26,216,214,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${frame.camera_angle===a.v?'rgba(26,216,214,0.3)':'rgba(255,255,255,0.07)'}`,color:frame.camera_angle===a.v?CYAN:'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:frame.camera_angle===a.v?600:400 }}>
              {a.label}
            </button>
          ))}
        </div>
        <p style={{ fontSize:10,color:'rgba(232,234,255,0.3)',marginTop:3 }}>{ANGLES.find(a=>a.v===frame.camera_angle)?.hint}</p>

        {label('Lens')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
          {LENSES.map(l=>(
            <button key={l} onClick={()=>onChange({lens_mm:l})}
              style={{ padding:'4px 8px',borderRadius:5,fontSize:11,background:frame.lens_mm===l?'rgba(212,175,55,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${frame.lens_mm===l?'rgba(212,175,55,0.3)':'rgba(255,255,255,0.07)'}`,color:frame.lens_mm===l?GOLD:'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:frame.lens_mm===l?600:400 }}>
              {l}mm
            </button>
          ))}
        </div>

        {label('Camera Movement')}
        <select value={frame.camera_movement} onChange={e=>onChange({camera_movement:e.target.value})} style={{ ...inp as React.CSSProperties,cursor:'pointer' }}>
          {MOVEMENTS.map(m=><option key={m.v} value={m.v}>{m.label} — {m.hint}</option>)}
        </select>

        {/* Lighting */}
        {label('💡 Lighting Type')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
          {LIGHT_TYPES.map(t=>(
            <button key={t} onClick={()=>onChange({lighting_setup:{...lighting,type:t}})}
              style={{ padding:'3px 7px',borderRadius:5,fontSize:10,background:lighting.type===t?'rgba(255,200,50,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${lighting.type===t?'rgba(255,200,50,0.3)':'rgba(255,255,255,0.07)'}`,color:lighting.type===t?'#FFC832':'rgba(232,234,255,0.5)',cursor:'pointer' }}>
              {t}
            </button>
          ))}
        </div>

        {label('Color Temperature')}
        <div style={{ display:'flex',gap:6 }}>
          {LIGHT_TEMPS.map(t=>(
            <button key={t.v} onClick={()=>onChange({lighting_setup:{...lighting,color_temp:t.v}})} title={t.hint}
              style={{ flex:1,padding:'6px 4px',borderRadius:7,background:lighting.color_temp===t.v?'rgba(255,255,255,0.08)':'rgba(255,255,255,0.03)',border:`1px solid ${lighting.color_temp===t.v?'rgba(255,255,255,0.2)':'rgba(255,255,255,0.07)'}`,cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:3 }}>
              <div style={{ width:16,height:16,borderRadius:'50%',background:t.color,flexShrink:0,border:'1px solid rgba(255,255,255,0.15)' }} />
              <span style={{ fontSize:9,color:lighting.color_temp===t.v?SNOW:'rgba(232,234,255,0.4)' }}>{t.label}</span>
            </button>
          ))}
        </div>

        {label('Lighting Mood / Notes')}
        <input value={lighting.mood??''} onChange={e=>onChange({lighting_setup:{...lighting,mood:e.target.value}})} placeholder="e.g. Harsh shadows, god ray through trees" style={inp as React.CSSProperties} />

        {label('Key Light Direction')}
        <input value={lighting.key_direction??''} onChange={e=>onChange({lighting_setup:{...lighting,key_direction:e.target.value}})} placeholder="e.g. 45° front-right, backlit, under-lit" style={inp as React.CSSProperties} />

        {/* Delivery */}
        {label('🎭 Dialogue Delivery Style')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4,marginBottom:8 }}>
          {DELIVERY_STYLES.map(s=>(
            <button key={s} onClick={()=>onChange({delivery_style:{...delivery,style:s}})}
              style={{ padding:'3px 8px',borderRadius:5,fontSize:11,background:delivery.style===s?'rgba(129,140,248,0.15)':'rgba(255,255,255,0.04)',border:`1px solid ${delivery.style===s?'rgba(129,140,248,0.35)':'rgba(255,255,255,0.07)'}`,color:delivery.style===s?'#818CF8':'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:delivery.style===s?600:400 }}>
              {s}
            </button>
          ))}
        </div>

        {label('Emotion')}
        <div style={{ display:'flex',flexWrap:'wrap',gap:4,marginBottom:8 }}>
          {EMOTIONS.map(e=>(
            <button key={e} onClick={()=>onChange({delivery_style:{...delivery,emotion:e}})}
              style={{ padding:'3px 7px',borderRadius:5,fontSize:10,background:delivery.emotion===e?'rgba(255,100,72,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${delivery.emotion===e?'rgba(255,100,72,0.3)':'rgba(255,255,255,0.07)'}`,color:delivery.emotion===e?'#FF6448':'rgba(232,234,255,0.5)',cursor:'pointer' }}>
              {e}
            </button>
          ))}
        </div>

        {label('Performance Notes')}
        <textarea value={delivery.notes??''} onChange={e=>onChange({delivery_style:{...delivery,notes:e.target.value}})} rows={2} placeholder="e.g. Voice breaking slightly, avoid eye contact, pause before 'forest'" style={{ ...inp as React.CSSProperties,resize:'vertical',lineHeight:1.6 }} />

        {/* Characters */}
        {label('Characters & Actress Vault')}
        <CharacterPicker vault={vault} selected={frame.character_refs??[]} onChange={ids=>onChange({character_refs:ids})} dialogue={frame.dialogue??''} />

        {/* AI prompt */}
        {label('AI Generation Prompt')}
        <textarea value={frame.prompt??''} onChange={e=>onChange({prompt:e.target.value})} rows={3} placeholder="cinematic 4K, golden hour, dramatic shadows…" style={{ ...inp as React.CSSProperties,resize:'vertical',lineHeight:1.6,marginBottom:8 }} />
        <button onClick={onAISuggest} disabled={suggesting}
          style={{ width:'100%',padding:'9px',borderRadius:8,background:suggesting?'rgba(212,175,55,0.1)':'rgba(212,175,55,0.15)',border:'1px solid rgba(212,175,55,0.3)',color:GOLD,fontSize:12,fontWeight:600,cursor:suggesting?'default':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6,marginBottom:6 }}>
          {suggesting?<><Loader2 size={13} className="animate-spin"/>Generating…</>:<><Sparkles size={13}/> Generate Video with Kling 3.0</>}
        </button>
        <p style={{ fontSize:10,color:'rgba(232,234,255,0.3)',textAlign:'center' }}>Uses 50 tokens. Requires KLING_API_KEY in Edge Function secrets.</p>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function StoryboardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [frames, setFrames] = useState<Frame[]>([]);
  const [vault, setVault] = useState<VaultPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string|null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ ...defForm });
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string|null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [track, setTrack] = useState<'all'|'master'|'action'>('all');
  const saveTimer = useRef<ReturnType<typeof setTimeout>|null>(null);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const [framesRes, vaultRes] = await Promise.all([
      supabase.from('storyboard_frames').select('*').eq('project_id',projectId).order('scene_number').order('shot_number'),
      supabase.from('actress_gallery').select('id,display_name,public_url,cref_prompt,face_description,is_primary').eq('user_id',user!.id).order('is_primary',{ascending:false}),
    ]);
    if (framesRes.error) addToast({title:'Failed to load storyboard',description:framesRes.error.message,variant:'error'});
    setFrames((framesRes.data??[]) as Frame[]);
    setVault(vaultRes.data??[]);
    setLoading(false);
  }, [projectId, user, addToast]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!projectId||!user) return;
    setSaving(true);
    const { data,error } = await supabase.from('storyboard_frames').insert({
      project_id:projectId, user_id:user.id,
      track:form.track, scene_number:parseInt(form.scene_number)||1, shot_number:parseInt(form.shot_number)||1,
      shot_type:form.shot_type, camera_angle:form.camera_angle, lens_mm:form.lens_mm, camera_movement:form.camera_movement,
      dialogue:form.dialogue||null, scene_context:form.scene_context||null,
      lighting_setup:form.lighting_setup, delivery_style:form.delivery_style,
      character_refs:form.character_refs, prompt:form.prompt||null, notes:form.notes||null,
      order_index:frames.length,
    }).select().maybeSingle();
    setSaving(false);
    if (error||!data) { addToast({title:'Failed to add frame',description:error?.message,variant:'error'}); return; }
    setFrames(prev=>[...prev,data as Frame]);
    setSelectedId(data.id);
    setShowAdd(false);
    setForm({...defForm});
    addToast({title:'Frame added',variant:'success'});
  };

  const handleUpdate = useCallback(async (id:string, updates:Partial<Frame>) => {
    setFrames(prev=>prev.map(f=>f.id===id?{...f,...updates}:f));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await supabase.from('storyboard_frames').update(updates).eq('id',id);
    }, 600);
  }, []);

  const handleDelete = async (id:string) => {
    await supabase.from('storyboard_frames').delete().eq('id',id);
    setFrames(prev=>prev.filter(f=>f.id!==id));
    if (selectedId===id) setSelectedId(null);
  };

  const handleUpload = async (frameId:string, file:File) => {
    if (!user||!projectId) return;
    setUploadingId(frameId);
    const ext = file.name.split('.').pop()||'jpg';
    const path = `storyboards/${projectId}/${frameId}.${ext}`;
    const { error:upErr } = await supabase.storage.from('storyboard-images').upload(path,file,{upsert:true,contentType:file.type});
    if (upErr) { addToast({title:'Storage not configured',description:'Create "storyboard-images" bucket in Supabase Storage.',variant:'error'}); setUploadingId(null); return; }
    const { data:u } = supabase.storage.from('storyboard-images').getPublicUrl(path);
    await handleUpdate(frameId,{image_url:u.publicUrl});
    setUploadingId(null);
    addToast({title:'Image uploaded',variant:'success'});
  };

  const handleAISuggest = async () => {
    const selected = frames.find(f=>f.id===selectedId);
    if (!selected) return;

    // If dialogue present → suggest camera/lighting (Claude)
    if ((selected.dialogue||'').trim()) {
      setSuggesting(true);
      const charNames = (selected.character_refs||[]).map(id=>vault.find(v=>v.id===id)?.display_name||'').filter(Boolean);
      const result = await aiSuggestFromDialogue(selected.dialogue!,selected.scene_context||'',charNames);
      if (result) {
        const updates: Partial<Frame> = {};
        if (result.shot_type) updates.shot_type = result.shot_type as string;
        if (result.camera_angle) updates.camera_angle = result.camera_angle as string;
        if (result.lens_mm) updates.lens_mm = result.lens_mm as number;
        if (result.camera_movement) updates.camera_movement = result.camera_movement as string;
        if ((result as any).lighting_type || (result as any).lighting_temp) {
          updates.lighting_setup = { type:(result as any).lighting_type as string, color_temp:(result as any).lighting_temp as string, mood:(result as any).lighting_mood as string||'', key_direction:(selected.lighting_setup?.key_direction||'45° front-left') };
        }
        if ((result as any).delivery_style || (result as any).delivery_emotion) {
          updates.delivery_style = { style:(result as any).delivery_style as string, emotion:(result as any).delivery_emotion as string, notes:(result as any).delivery_notes as string||'' };
        }
        await handleUpdate(selectedId!,updates);
        addToast({title:'AI suggested camera + lighting + delivery',description:(result as Record<string,unknown>).reason as string|undefined,variant:'success'});
      } else {
        addToast({title:'AI suggestion unavailable',description:'Check API configuration',variant:'error'});
      }
      setSuggesting(false);
      return;
    }

    // If prompt present → generate video with Kling via Edge Function
    if ((selected.prompt||'').trim()) {
      setSuggesting(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const crefPrompt = (selected.character_refs||[]).map(id=>{const v=vault.find(vv=>vv.id===id);return v?.cref_prompt||`${v?.display_name||''} --cref ${v?.public_url||''}`;}).join(' ');
        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`, {
          method:'POST',
          headers:{'Content-Type':'application/json','Authorization':`Bearer ${session?.access_token}`},
          body:JSON.stringify({ action:'generate_video', frame_id:selected.id, project_id:projectId, prompt:selected.prompt, image_url:selected.image_url, cref_prompt:crefPrompt }),
        });
        const data = await res.json();
        if (data.result?.task_id) {
          addToast({title:'Kling 3.0 — Video generation started!',description:`Task: ${data.result.task_id}. Check back in 2-3 minutes.`,variant:'success'});
          await handleUpdate(selectedId!,{generation_status:'processing'});
        } else if (data.error) {
          addToast({title:'Generation failed',description:data.error,variant:'error'});
        }
      } catch(err) {
        addToast({title:'Generation failed',description:String(err),variant:'error'});
      }
      setSuggesting(false);
      return;
    }

    addToast({title:'Add dialogue or a generation prompt first',variant:'error'});
  };

  const displayed = track==='all'?frames:frames.filter(f=>f.track===track);
  const scenes = Array.from(new Set(displayed.map(f=>f.scene_number))).sort((a,b)=>a-b);
  const selectedFrame = frames.find(f=>f.id===selectedId)||null;

  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'60vh',color:'#8892B0',gap:12}}>
      <Loader2 size={22} style={{color:GOLD}} className="animate-spin"/> Loading storyboard…
    </div>
  );

  return (
    <div style={{display:'flex',height:'calc(100vh - 56px)',overflow:'hidden',background:VOID}}>
      {/* Main area */}
      <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
        {/* Toolbar */}
        <div style={{padding:'10px 20px',borderBottom:'1px solid rgba(212,175,55,0.08)',display:'flex',alignItems:'center',gap:10,background:'rgba(5,5,14,0.6)',flexShrink:0,flexWrap:'wrap'}}>
          <span style={{fontSize:15,fontWeight:700,color:GOLD,marginRight:4}}>Storyboard</span>
          <span style={{fontSize:12,color:'rgba(232,234,255,0.35)'}}>{frames.length} frames · {vault.length} vault photos</span>
          <div style={{display:'flex',gap:3,background:'rgba(255,255,255,0.04)',borderRadius:7,padding:'3px',marginLeft:'auto'}}>
            {(['all','master','action'] as const).map(t=>(
              <button key={t} onClick={()=>setTrack(t)} style={{padding:'4px 12px',borderRadius:5,fontSize:11,fontWeight:500,background:track===t?'rgba(212,175,55,0.15)':'transparent',border:`1px solid ${track===t?'rgba(212,175,55,0.3)':'transparent'}`,color:track===t?GOLD:'rgba(232,234,255,0.45)',cursor:'pointer',textTransform:'capitalize'}}>
                {t}
              </button>
            ))}
          </div>
          <button onClick={()=>setShowAdd(true)} style={{display:'flex',alignItems:'center',gap:5,padding:'7px 14px',borderRadius:8,background:GOLD,border:'none',color:VOID,fontWeight:700,fontSize:13,cursor:'pointer'}}>
            <Plus size={13}/> Add Frame
          </button>
        </div>

        {/* Frame grid */}
        <div style={{flex:1,overflowY:'auto',padding:'20px'}}>
          {frames.length===0 ? (
            <div style={{textAlign:'center',padding:'4rem 2rem',background:'rgba(255,255,255,0.02)',borderRadius:16,border:'1px dashed rgba(255,255,255,0.08)'}}>
              <Camera size={48} style={{color:GOLD,margin:'0 auto 16px',opacity:0.5}}/>
              <h3 style={{color:SNOW,fontSize:18,fontWeight:600,marginBottom:8}}>Start Your Visual Story</h3>
              <p style={{color:'#8892B0',marginBottom:20,fontSize:14,maxWidth:360,margin:'0 auto 20px'}}>Add storyboard frames with dialogue, lighting, and character refs from your Actress Vault.</p>
              <button onClick={()=>setShowAdd(true)} style={{background:GOLD,color:VOID,border:'none',borderRadius:10,padding:'10px 24px',fontWeight:700,cursor:'pointer',fontSize:14}}>Add First Frame</button>
            </div>
          ) : (
            scenes.map(sceneNum=>{
              const sceneFrames = displayed.filter(f=>f.scene_number===sceneNum);
              return (
                <div key={sceneNum} style={{marginBottom:28}}>
                  <div style={{fontSize:12,fontWeight:700,color:CYAN,textTransform:'uppercase',letterSpacing:'0.1em',marginBottom:12,paddingBottom:8,borderBottom:`1px solid ${CYAN}25`}}>
                    Scene {sceneNum} <span style={{fontWeight:400,color:'rgba(232,234,255,0.3)',marginLeft:6}}>{sceneFrames.length} shots</span>
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:`repeat(auto-fill,minmax(${selectedId?'180px':'220px'},1fr))`,gap:10}}>
                    {sceneFrames.map(frame=>(
                      <FrameCard key={frame.id} frame={frame} vault={vault} active={selectedId===frame.id}
                        onClick={()=>setSelectedId(prev=>prev===frame.id?null:frame.id)}
                        onDelete={()=>handleDelete(frame.id)}
                        uploading={uploadingId===frame.id}
                        onUpload={f=>handleUpload(frame.id,f)}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selectedFrame && (
        <DetailPanel frame={selectedFrame} vault={vault}
          onChange={updates=>handleUpdate(selectedFrame.id,updates)}
          onClose={()=>setSelectedId(null)}
          onAISuggest={handleAISuggest}
          suggesting={suggesting}
        />
      )}

      {/* Add Frame Modal */}
      {showAdd && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
          <div style={{background:'#0D0D1A',border:'1px solid rgba(212,175,55,0.2)',borderRadius:16,padding:'2rem',width:'100%',maxWidth:540,color:SNOW,maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.5rem'}}>
              <h2 style={{fontWeight:700,fontSize:'1.1rem',color:GOLD}}>Add Storyboard Frame</h2>
              <button onClick={()=>setShowAdd(false)} style={{background:'none',border:'none',color:'#8892B0',cursor:'pointer'}}><X size={20}/></button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.85rem'}}>
              {[['Track','track',['master','action']],['Scene #','scene_number'],['Shot #','shot_number']].map(([lbl,key,opts])=>(
                <div key={key as string} style={key==='track'?{}:{}}>{
                  <div>
                    <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.3rem'}}>{lbl as string}</label>
                    {opts ? (
                      <select value={(form as Record<string,unknown>)[key as string] as string} onChange={e=>setForm(f=>({...f,[key as string]:e.target.value}))}
                        style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem'}}>
                        {(opts as string[]).map(o=><option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input type="number" value={(form as Record<string,unknown>)[key as string] as string} onChange={e=>setForm(f=>({...f,[key as string]:e.target.value}))}
                        style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem'}}/>
                    )}
                  </div>
                }</div>
              ))}
              <div style={{gridColumn:'span 2'}}>
                <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.3rem'}}>Dialogue / Scene Text</label>
                <textarea value={form.dialogue} onChange={e=>setForm(f=>({...f,dialogue:e.target.value}))} rows={3} placeholder="Paste dialogue or describe the action…"
                  style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem',resize:'vertical',fontFamily:'inherit'}}/>
              </div>
              {(['Shot Type','Camera Angle'] as const).map((lbl,i)=>{
                const key = i===0?'shot_type':'camera_angle';
                const opts = i===0?SHOT_TYPES.map(s=>({v:s.v,l:`${s.v} — ${s.label}`})):ANGLES.map(a=>({v:a.v,l:a.label}));
                return (
                  <div key={lbl}>
                    <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.3rem'}}>{lbl}</label>
                    <select value={(form as Record<string,unknown>)[key] as string} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}
                      style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem'}}>
                      {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </div>
                );
              })}
              <div>
                <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.3rem'}}>Lens (mm)</label>
                <select value={form.lens_mm} onChange={e=>setForm(f=>({...f,lens_mm:Number(e.target.value)}))}
                  style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem'}}>
                  {LENSES.map(l=><option key={l} value={l}>{l}mm</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.3rem'}}>Lighting</label>
                <select value={form.lighting_setup.type} onChange={e=>setForm(f=>({...f,lighting_setup:{...f.lighting_setup,type:e.target.value}}))}
                  style={{width:'100%',background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'0.55rem 0.7rem',color:SNOW,outline:'none',fontSize:'0.875rem'}}>
                  {LIGHT_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              {vault.length>0 && (
                <div style={{gridColumn:'span 2'}}>
                  <label style={{fontSize:'0.75rem',color:'#8892B0',display:'block',marginBottom:'0.5rem'}}>Characters (from Actress Vault)</label>
                  <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                    {vault.map(p=>{
                      const active=form.character_refs.includes(p.id);
                      return (
                        <button key={p.id} onClick={()=>setForm(f=>({...f,character_refs:active?f.character_refs.filter(id=>id!==p.id):[...f.character_refs,p.id]}))}
                          style={{display:'flex',alignItems:'center',gap:6,padding:'4px 10px',borderRadius:20,background:active?'rgba(212,175,55,0.12)':'rgba(255,255,255,0.04)',border:`1px solid ${active?'rgba(212,175,55,0.3)':'rgba(255,255,255,0.08)'}`,cursor:'pointer'}}>
                          {p.public_url && <img src={p.public_url} alt="" style={{width:20,height:20,borderRadius:'50%',objectFit:'cover'}}/>}
                          <span style={{fontSize:12,color:active?GOLD:'rgba(232,234,255,0.6)'}}>{p.display_name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <button onClick={handleAdd} disabled={saving}
              style={{background:saving?'#6B5B1A':GOLD,color:VOID,border:'none',borderRadius:8,padding:'0.7rem',fontWeight:700,cursor:'pointer',width:'100%',marginTop:'1.5rem',fontSize:'0.9rem',display:'flex',alignItems:'center',justifyContent:'center',gap:6}}>
              {saving?<><Loader2 size={14} className="animate-spin"/>Adding…</>:'Add Frame'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
