export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export type TimePreset = 'dawn' | 'morning' | 'noon' | 'sunset' | 'night';

export type CameraMode = 'follow' | 'wide' | 'overhead' | 'firstperson' | 'drone';

export type WeatherMode = 'clear' | 'breeze' | 'rain' | 'mist';

export type GraphicsQuality = 'high' | 'balanced';

export type PhotoFilter = 'natural' | 'golden' | 'crisp' | 'vintage';

export type BadgeId =
  | 'first_stamp'
  | 'all_stamps'
  | 'quill_hunter'
  | 'rooftop_climber'
  | 'pond_explorer'
  | 'sampan_captain'
  | 'cycle_courier'
  | 'striker_hattrick'
  | 'cat_friend'
  | 'speed_runner';

export interface BadgeDef {
  id: BadgeId;
  title: string;
  description: string;
  merit: number;
}

export const BADGES: BadgeDef[] = [
  {
    id: 'first_stamp',
    title: 'First Footprint',
    description: 'Stamp your first landmark in the Darul Huda Assam Passport.',
    merit: 50,
  },
  {
    id: 'all_stamps',
    title: 'Campus Ambassador',
    description: 'Collect all 8 landmark stamps across the Assam campus.',
    merit: 250,
  },
  {
    id: 'quill_hunter',
    title: 'Scholar of Light',
    description: 'Gather at least 6 Golden Quills hidden around the campus.',
    merit: 150,
  },
  {
    id: 'rooftop_climber',
    title: 'Skyline Architect',
    description: 'Ascend to the 3rd-Floor Rooftop Terrace or glide from above.',
    merit: 100,
  },
  {
    id: 'pond_explorer',
    title: 'Monsoon Wader',
    description: 'Wade into the East Field or Masjid ponds or skip a pebble from the jetty.',
    merit: 75,
  },
  {
    id: 'sampan_captain',
    title: 'Sampan Navigator',
    description: 'Board and row the traditional wooden Sampan boat.',
    merit: 75,
  },
  {
    id: 'cycle_courier',
    title: 'Campus Cyclist',
    description: 'Mount the teal campus bicycle and cruise the grounds.',
    merit: 75,
  },
  {
    id: 'striker_hattrick',
    title: 'Field Striker',
    description: 'Score 3 goals on the Big Football Field.',
    merit: 150,
  },
  {
    id: 'cat_friend',
    title: 'Friend of Milo',
    description: 'Befriend and pet Milo, the roaming campus tabby cat.',
    merit: 75,
  },
  {
    id: 'speed_runner',
    title: 'Gate-to-Masjid Sprinter',
    description: 'Complete the 8-checkpoint Campus Time Trial circuit.',
    merit: 200,
  },
];

export interface TimeTrialGate {
  id: string;
  label: string;
  x: number;
  z: number;
}

export const TIME_TRIAL_GATES: TimeTrialGate[] = [
  { id: 'tt1', label: 'Main Gate Avenue', x: -70, z: 42 },
  { id: 'tt2', label: 'Sand Volleyball Plaza', x: -37, z: 36 },
  { id: 'tt3', label: 'Model School Curve', x: -46, z: 4 },
  { id: 'tt4', label: 'North Cottage Lawn', x: -16, z: -42 },
  { id: 'tt5', label: 'Canteen Straight', x: -6, z: -18 },
  { id: 'tt6', label: 'East Garden Entry', x: 10, z: 4 },
  { id: 'tt7', label: 'Big Football Field Dash', x: 38, z: 10 },
  { id: 'tt8', label: 'Grand Masjid Finish', x: 30, z: 46 },
];

export interface ScheduleSlot {
  startHour: number;
  endHour: number;
  title: string;
  activity: string;
}

export const CAMPUS_SCHEDULE: ScheduleSlot[] = [
  { startHour: 4.5, endHour: 6.25, title: 'Fajr Dawn', activity: 'Morning Reflection & Recitation' },
  { startHour: 6.25, endHour: 8.5, title: 'Morning Assembly', activity: 'Garden Walk & Model School Prep' },
  { startHour: 8.5, endHour: 12.5, title: 'Academic Hours', activity: 'Lectures & Library Research' },
  { startHour: 12.5, endHour: 14.5, title: 'Zuhr & Canteen', activity: 'Midday Prayer & Assam Lunch' },
  { startHour: 14.5, endHour: 16.5, title: 'Afternoon Study', activity: 'Seminars & Pond Breeze' },
  { startHour: 16.5, endHour: 18.25, title: 'Asr Recreation', activity: 'Football Field, Volleyball & Chai' },
  { startHour: 18.25, endHour: 20.0, title: 'Maghrib Glow', activity: 'Lanterns & Courtyard Gathering' },
  { startHour: 20.0, endHour: 24.0, title: 'Isha & Night Study', activity: 'Stargazing & Quiet Campus' },
  { startHour: 0.0, endHour: 4.5, title: 'Late Night', activity: 'Fireflies & Tranquil Grounds' },
];

export function getCurrentScheduleSlot(hours: number): ScheduleSlot {
  const h = ((hours % 24) + 24) % 24;
  return (
    CAMPUS_SCHEDULE.find((s) => h >= s.startHour && h < s.endHour) ??
    CAMPUS_SCHEDULE[0]
  );
}

export interface CustomWaypoint {
  x: number;
  z: number;
  label: string;
}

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

// Exact Expanded Assam Campus Landmarks
export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'main_gate',
    name: 'Campus Main Gate',
    subtitle: 'South-West Entrance Avenue',
    x: -82,
    z: 42.5,
    radius: 7.5,
    spawnOffset: { x: 4, z: 0 },
    stampLabel: 'Gate Stamp',
    description:
      'The welcoming entrance arch at the south-west corner of the expanded Darul Huda Assam Off-Campus, opening onto the avenue beside the sand sports plaza.',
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
    x: -56,
    z: 2,
    radius: 8.5,
    spawnOffset: { x: 8.5, z: 6 },
    stampLabel: 'School Stamp',
    description:
      'Positioned along the spacious western avenue with its signature green sloped Assam roof, looking south toward the golden-sand Volleyball Court.',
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
    id: 'sand_volleyball',
    name: 'Sand Plaza & Volleyball Court',
    subtitle: 'Gate-Side Golden Sand Court',
    x: -37,
    z: 25,
    radius: 11.0,
    spawnOffset: { x: 0, z: 11.5 },
    stampLabel: 'Volleyball Stamp',
    description:
      'The former pond beside the Main Gate and Model School is now completely filled with smooth golden Brahmaputra sand, featuring an official Sand Volleyball Court and open recreation plaza.',
    rewardType: 'cheer',
    challenge: {
      question: 'What occupies the filled sand grounds between the Main Gate and Model School?',
      options: [
        'A Sand Volleyball Court and recreation sand plaza leading toward the Big Football Field',
        'An underground subway station',
        'A timber sawmill yard',
      ],
      correctIndex: 0,
      explanation:
        'Filled with fine river sand for safe outdoor sports, students gather here daily for evening volleyball rallies.',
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
    subtitle: 'North-West Orchard Residence',
    x: -24,
    z: -48,
    radius: 7.5,
    spawnOffset: { x: 6.5, z: 4 },
    stampLabel: 'Cottage Stamp',
    description:
      'A quiet north-west residential cottage overlooking the expansive northern lawns and tea-garden orchards.',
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
    x: 44,
    z: 48,
    radius: 11.5,
    spawnOffset: { x: -13, z: -2 },
    stampLabel: 'Masjid Stamp',
    description:
      'Standing proudly in the south-east corner south of the Big Football Field and beside the South Park, crowned with its central dome and four corner minarets.',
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
    x: -74,
    z: 39,
    robeColor: '#0f766e',
    greeting:
      'Assalamu Alaikum and welcome to the expanded Darul Huda Assam Campus! The old gate pond is now a sunny Sand Volleyball Court right ahead.',
    tip: 'Press M anytime to open the expanded Campus Map and explore the Big Football Field to the east.',
    patrolRadius: 2.0,
  },
  {
    id: 'npc_teacher',
    name: 'Usthad Karim',
    role: 'Model School Faculty',
    x: -47,
    z: 5,
    robeColor: '#1d4ed8',
    greeting:
      'Welcome to Darul Huda Model School! Just south of us is our new golden-sand Volleyball Court, and east lies the Academic-Hostel Courtyard.',
    tip: 'Walk straight into the south archway of the Academic Building to climb all 3 floors up to the Rooftop Terrace!',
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
      'You made it inside the Courtyard! From here you can walk east straight out to our massive new 50-meter Football Field!',
    tip: 'Head north past the Hostel wing to find the Canteen, Open Bathroom, and the North Cottage.',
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
    tip: 'Bring friends over to the Sand Volleyball Court near the gate or test your aim on the Big Football Field.',
    patrolRadius: 1.8,
  },
  {
    id: 'npc_imam',
    name: 'Imam Hasan',
    role: 'Grand Masjid Caretaker',
    x: 31,
    z: 45,
    robeColor: '#1e293b',
    greeting:
      'Welcome to the Grand Masjid courtyard. To the north stretches the Big Football Field and East Field Pond with our wooden Sampan boat.',
    tip: 'Check the South Park, Sand Volleyball Court, and Football Field center spot for Golden Quills!',
    patrolRadius: 2.2,
  },
];

export const GOLDEN_QUILLS: QuillDef[] = [
  { id: 'q1', x: -75, y: 1.4, z: 42.5, label: 'Main Gate Avenue Quill' },
  { id: 'q2', x: -37, y: 1.8, z: 25, label: 'Sand Volleyball Court Quill' },
  { id: 'q3', x: -51, y: 1.4, z: -10, label: 'Model School Quill' },
  { id: 'q4', x: -37, y: 1.4, z: 0, label: 'West Garden Quill' },
  { id: 'q5', x: -14, y: 12.6, z: 5.2, label: 'Rooftop Terrace Quill' },
  { id: 'q6', x: 9, y: 1.4, z: 0, label: 'East Garden Quill' },
  { id: 'q7', x: -12, y: 1.4, z: -22, label: 'Canteen Veranda Quill' },
  { id: 'q8', x: 2, y: 1.4, z: -22, label: 'North Washcourt Quill' },
  { id: 'q9', x: -24, y: 1.4, z: -36, label: 'Cottage Lawn Quill' },
  { id: 'q10', x: 38, y: 1.4, z: 10, label: 'Big Football Field Quill' },
  { id: 'q11', x: 0, y: 1.4, z: 52, label: 'South Park Quill' },
  { id: 'q12', x: 44, y: 2.2, z: 36, label: 'Grand Masjid Steps Quill' },
];
