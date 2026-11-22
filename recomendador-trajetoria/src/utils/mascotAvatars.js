import avatar0 from '../assets/img/calendar.png'
import avatar1 from '../assets/img/checklist.png'
import avatar2 from '../assets/img/presenting.png'
import avatar3 from '../assets/img/reading.png'
import avatar4 from '../assets/img/salomao-celebrating.png'
import avatar5 from '../assets/img/salomao-coffee.png'
import avatar6 from '../assets/img/salomao-happy.png'
import avatar7 from '../assets/img/salomao-heart.png'
import avatar8 from '../assets/img/salomao-looking-back.png'
import avatar9 from '../assets/img/salomao-pondering.png'
import avatar10 from '../assets/img/salomao-sleeping.png'
import avatar11 from '../assets/img/salomao-surprised.png'
import avatar12 from '../assets/img/salomao-waving.png'
import avatar13 from '../assets/img/settings.png'
import avatar14 from '../assets/img/thinking.png'
import avatar15 from '../assets/img/upload.png'
import avatar16 from '../assets/img/verified.png'

export const mascotAvatars = [
  { id: 'calendar', label: 'Agenda', src: avatar0 },
  { id: 'checklist', label: 'Organizado', src: avatar1 },
  { id: 'presenting', label: 'Apresentando', src: avatar2 },
  { id: 'reading', label: 'Lendo', src: avatar3 },
  { id: 'salomao-celebrating', label: 'Comemorando', src: avatar4 },
  { id: 'salomao-coffee', label: 'Café', src: avatar5 },
  { id: 'salomao-happy', label: 'Contente', src: avatar6 },
  { id: 'salomao-heart', label: 'Carinhoso', src: avatar7 },
  { id: 'salomao-looking-back', label: 'De costas', src: avatar8 },
  { id: 'salomao-pondering', label: 'Refletindo', src: avatar9 },
  { id: 'salomao-sleeping', label: 'Dormindo', src: avatar10 },
  { id: 'salomao-surprised', label: 'Surpreso', src: avatar11 },
  { id: 'salomao-waving', label: 'Acenando', src: avatar12 },
  { id: 'settings', label: 'Estudioso', src: avatar13 },
  { id: 'thinking', label: 'Pensando', src: avatar14 },
  { id: 'upload', label: 'Histórico', src: avatar15 },
  { id: 'verified', label: 'Confirmado', src: avatar16 },
]

export function getMascotAvatar(id) {
  return mascotAvatars.find((avatar) => avatar.id === id) || null
}
