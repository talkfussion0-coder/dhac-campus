export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export type TimePreset = 'dawn' | 'morning' | 'noon' | 'sunset' | 'night';

export type CameraMode = 'follow' | 'wide' | 'overhead' | 'firstperson';

export type WeatherMode = 'clear' | 'breeze' | 'rain' | 'mist';

export type GraphicsQuality = 'high' | 'balanced';

export type PhotoFilter = 'natural' | 'golden' | 'crisp' | 'vintage';

export const TIME_PRESET_HOURS: Record<TimePreset, number> = {
  dawn: 5.75,
  morning: 8.0,
  noon: 12.5,
  sunset: 17.75,
  night: 21.5,
};

export function formatGameClock(hoursInput: number): {
  clockText: string;
  period: 'Dawn' | 'Morning' | 'Afternoon' | 'Sunset' | 'Night';
  skyPhase: 'dawn' | 'day' | 'sunset' | 'night';
  presetMatch: TimePreset;
} {
  const wrapped = ((hoursInput % 24) + 24) % 24;
  const totalMinutes = Math.floor(wrapped * 60);
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const clockText = `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;

  if (wrapped >= 5 && wrapped < 6.75) {
    return { clockText, period: 'Dawn', skyPhase: 'dawn', presetMatch: 'dawn' };
  }
  if (wrapped >= 6.75 && wrapped < 11.75) {
    return { clockText, period: 'Morning', skyPhase: 'day', presetMatch: 'morning' };
  }
  if (wrapped >= 11.75 && wrapped < 16.5) {
    return { clockText, period: 'Afternoon', skyPhase: 'day', presetMatch: 'noon' };
  }
  if (wrapped >= 16.5 && wrapped < 18.75) {
    return { clockText, period: 'Sunset', skyPhase: 'sunset', presetMatch: 'sunset' };
  }
  return { clockText, period: 'Night', skyPhase: 'night', presetMatch: 'night' };
}

export interface AvatarConfig {
  name: string;
  robeColor: string;
  robeName: string;
}

export const ROBE_PRESETS: Array<{ name: string; hex: string; accent: string }> = [
  { name: 'Emerald Sage', hex: '#0f766e', accent: '#f59e0b' },
  { name: 'Royal Indigo', hex: '#1d4ed8', accent: '#fbbf24' },
  { name: 'Terracotta', hex: '#b45309', accent: '#fef3c7' },
  { name: 'Midnight Slate', hex: '#1e293b', accent: '#10b981' },
];

export interface QuizChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  bonusPoints: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  spawnOffset: { x: number; z: number };
  description: string;
  stampLabel: string;
  challenge?: QuizChallenge;
  rewardType?: 'stamina' | 'cheer';
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  robeColor: string;
  greeting: string;
  tip: string;
  patrolRadius: number;
}

export interface QuillDef {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface ActivePrompt {
  kind: 'landmark' | 'npc' | 'activity';
  id: string;
  title: string;
  actionLabel: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'sky';
}

// Exact Assam Campus Landmarks mapped to the satellite layout
export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'main_gate',
    name: 'Campus Main Gate',
    subtitle: 'South-West Entrance Road',
    x: -56,
    z: 36,
    radius: 7.5,
    spawnOffset: { x: 4, z: 0 },
    stampLabel: 'Gate Stamp',
    description:
      'The welcoming entrance arch at the south-west corner of the Darul Huda Assam Off-Campus, opening onto the main campus road beside the pond.',
    challenge: {
      question: 'In which district of Assam is the Darul Huda Assam Off-Campus located?',
      options: [
        'Barpeta district (Baisha-Barmara)',
        'Tinsukia tea highlands',
        'Majuli river island',
      ],
      correctIndex: 0,
      explanation:
        'Established in 2013 at Baisha-Barmara in Barpeta district, it is the first off-campus center of DHIU in Northeast India.',
      bonusPoints: 150,
    },
  },
  {
    id: 'model_school',
    name: 'Darul Huda Model School',
    subtitle: 'Green-Roofed West Wing',
    x: -50,
    z: 2,
    radius: 8.5,
    spawnOffset: { x: 8.5, z: 6 },
    stampLabel: 'School Stamp',
    description:
      'Positioned along the western boundary road with its signature green sloped Assam roof, blending moral education with modern schooling.',
    challenge: {
      question: 'What educational approach defines Darul Huda Model School?',
      options: [
        'Integrating traditional Islamic values with contemporary academic subjects',
        'Evening-only vocational carpentry',
        'Strictly remote correspondence courses',
      ],
      correctIndex: 0,
      explanation:
        'The Model School serves local families in Assam with balanced foundational academics and character education.',
      bonusPoints: 150,
    },
  },
  {
    id: 'campus_pond',
    name: 'Campus Pond',
    subtitle: 'Reflective Water Court',
    x: -31,
    z: 24,
    radius: 9.0,
    spawnOffset: { x: 0, z: 9.5 },
    stampLabel: 'Pond Stamp',
    description:
      'A serene rectangular Assam pond framed between the main gate avenue and the academic frontage, cooling the breeze across the campus.',
    challenge: {
      question: 'How do traditional Assam campus ponds (pukurs) benefit the grounds?',
      options: [
        'Rainwater harvesting, natural drainage, and microclimate cooling',
        'Generating tidal ocean waves',
        'Storing winter snowpack',
      ],
      correctIndex: 0,
      explanation:
        'Assam campuses naturally integrate ponds for monsoon water retention and breezy open-air tranquility.',
      bonusPoints: 150,
    },
  },
  {
    id: 'academic_wing',
    name: 'Academic Building',
    subtitle: '3-Floor South Wing & Gardens',
    x: -14,
    z: 8,
    radius: 9.5,
    spawnOffset: { x: 0, z: 6 },
    stampLabel: 'Academic Stamp',
    description:
      'The three-story south wing of the central complex, flanked by East and West Gardens, featuring colonnade verandas, three walkable gallery floors, and a rooftop terrace.',
    challenge: {
      question: 'How are the Academic Building and Hostel arranged on this campus?',
      options: [
        'As two connected three-story wings of one quadrangle enclosing a central Courtyard',
        'Inside two separate underground tunnels',
        'On floating barges across the river',
      ],
      correctIndex: 0,
      explanation:
        'The Academic south wing and Hostel north wing unite via side corridors around a sunlit open Courtyard, crowned by an open rooftop terrace.',
      bonusPoints: 150,
    },
  },
  {
    id: 'hostel_courtyard',
    name: 'Hostel & Central Courtyard',
    subtitle: '3-Floor North Wing & Rooftop Terrace',
    x: -14,
    z: -1,
    radius: 8.5,
    spawnOffset: { x: 0, z: 0 },
    stampLabel: 'Courtyard Stamp',
    description:
      'Step through the Academic arch into the open Courtyard connecting the three-story Academic and Hostel wings. Climb the Courtyard stairs through all three floors and take the north stair up to the open Rooftop Terrace!',
    rewardType: 'cheer',
    challenge: {
      question: 'Why is an enclosed open Courtyard placed between the Academic and Hostel wings?',
      options: [
        'It brings daylight, cross-ventilation, and a shared gathering space for students',
        'It is used to park heavy freight trains',
        'It blocks all rain from falling inside Assam',
      ],
      correctIndex: 0,
      explanation:
        'An open-sky quadrangle maximizes airflow and fosters community life right between classrooms, dormitories, and the rooftop terrace.',
      bonusPoints: 150,
    },
  },
  {
    id: 'canteen',
    name: 'Campus Canteen',
    subtitle: 'Teal-Roofed Dining Hall',
    x: -20,
    z: -21,
    radius: 8.0,
    spawnOffset: { x: -6, z: 5 },
    stampLabel: 'Canteen Stamp',
    description:
      'Set directly north of the Hostel wing with its teal-green pitched roof, serving hot meals, Malabar snacks, and fragrant Assam tea.',
    rewardType: 'stamina',
    challenge: {
      question: 'What world-famous beverage is Assam especially renowned for producing?',
      options: [
        'Rich, malty Assam black tea',
        'Alpine glacial mineral cider',
        'Desert cactus nectar',
      ],
      correctIndex: 0,
      explanation:
        'Assam tea gives campus breaks an energizing warmth—enjoy a complimentary Sprint Boost here!',
      bonusPoints: 150,
    },
  },
  {
    id: 'cottage',
    name: 'North Faculty Cottage',
    subtitle: 'North-West Residence',
    x: -24,
    z: -44,
    radius: 7.5,
    spawnOffset: { x: 6.5, z: 4 },
    stampLabel: 'Cottage Stamp',
    description:
      'A quiet north-west residential cottage overlooking the large northern ponds along the upper campus boundary.',
    challenge: {
      question: 'Which campus facilities sit immediately south of the North Cottage?',
      options: [
        'The Canteen, Washblock & Open Bathroom, and the Hostel wing',
        'The Grand Masjid minaret courtyard',
        'The Main Gate entrance road',
      ],
      correctIndex: 0,
      explanation:
        'Heading south from the Cottage leads directly past the Canteen and Open Bathroom into the Hostel & Courtyard.',
      bonusPoints: 150,
    },
  },
  {
    id: 'grand_mosque',
    name: 'Grand Masjid',
    subtitle: 'Darul Huda Islamic Sanctuary',
    x: 38,
    z: 39,
    radius: 10.5,
    spawnOffset: { x: -11, z: -2 },
    stampLabel: 'Masjid Stamp',
    description:
      'Standing proudly in the south-east corner beside the Field and Park, crowned with its central dome and four corner minarets.',
    rewardType: 'cheer',
    challenge: {
      question: 'When was the Grand Masjid (Jamia Masjid) at Darul Huda Assam officially inaugurated?',
      options: [
        'February 2022',
        'July 1965',
        'December 1990',
      ],
      correctIndex: 0,
      explanation:
        'Inaugurated in February 2022, the Grand Masjid anchors daily prayers, Friday congregations, and spiritual gatherings.',
      bonusPoints: 200,
    },
  },
];

export const NPCS: NpcDef[] = [
  {
    id: 'npc_gatekeeper',
    name: 'Rafiq',
    role: 'Campus Guide',
    x: -49,
    z: 33,
    robeColor: '#0f766e',
    greeting:
      'Assalamu Alaikum and welcome to the Darul Huda Assam Campus! Follow the grey roads past the Pond toward the Model School and Academic Block.',
    tip: 'Press M anytime to view the exact satellite-aligned Campus Map and fast-travel between buildings.',
    patrolRadius: 2.0,
  },
  {
    id: 'npc_teacher',
    name: 'Usthad Karim',
    role: 'Model School Faculty',
    x: -41,
    z: 5,
    robeColor: '#1d4ed8',
    greeting:
      'Welcome to Darul Huda Model School! Just to our east are the West Garden and the Academic-Hostel Courtyard complex.',
    tip: 'Walk straight into the south archway of the Academic Building to enter the inner Courtyard!',
    patrolRadius: 2.2,
  },
  {
    id: 'npc_student',
    name: 'Tariq',
    role: 'Senior Hosteller',
    x: -14,
    z: -1,
    robeColor: '#065f46',
    greeting:
      'You made it inside the Courtyard! The Academic wing is to the south and our Hostel wing is right here to the north.',
    tip: 'Head north past the Hostel wing to find the Canteen, Toilet, Open Bathroom, and the North Cottage.',
    patrolRadius: 2.5,
  },
  {
    id: 'npc_canteen',
    name: 'Brother Bilal',
    role: 'Canteen Steward',
    x: -26,
    z: -16,
    robeColor: '#b45309',
    greeting:
      'Fresh Assam chai and snacks are ready under the teal roof! Inspect the Canteen beacon to activate a Sprint Boost.',
    tip: 'Look for a glowing Golden Quill near the Open Bathroom and another up by the Cottage!',
    patrolRadius: 1.8,
  },
  {
    id: 'npc_imam',
    name: 'Imam Hasan',
    role: 'Grand Masjid Caretaker',
    x: 26,
    z: 36,
    robeColor: '#1e293b',
    greeting:
      'Welcome to the Grand Masjid courtyard. Across the Field to the north-west lies the Academic Block, and to the west sits the Campus Park.',
    tip: 'Check the Sports Field and the South Park for extra Golden Quills before completing your Passport!',
    patrolRadius: 2.2,
  },
];

export const GOLDEN_QUILLS: QuillDef[] = [
  { id: 'q1', x: -50, y: 1.4, z: 36, label: 'Gate Road Quill' },
  { id: 'q2', x: -31, y: 1.5, z: 16, label: 'Pond Embankment Quill' },
  { id: 'q3', x: -46, y: 1.4, z: -8, label: 'Model School Loop Quill' },
  { id: 'q4', x: -37, y: 1.4, z: 0, label: 'West Garden Quill' },
  { id: 'q5', x: -14, y: 12.6, z: 5.2, label: 'Rooftop Terrace Quill' },
  { id: 'q6', x: 9, y: 1.4, z: 0, label: 'East Garden Quill' },
  { id: 'q7', x: -12, y: 1.4, z: -22, label: 'Canteen Veranda Quill' },
  { id: 'q8', x: 2, y: 1.4, z: -22, label: 'North Washcourt Quill' },
  { id: 'q9', x: -24, y: 1.4, z: -34, label: 'Cottage Path Quill' },
  { id: 'q10', x: 22, y: 1.4, z: 14, label: 'Sports Field Quill' },
  { id: 'q11', x: 0, y: 1.4, z: 45, label: 'Campus Park Quill' },
  { id: 'q12', x: 38, y: 2.2, z: 29, label: 'Grand Masjid Steps Quill' },
];
