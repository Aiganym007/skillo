import type { Conversation, FriendRequest, UserStats, NotificationItem, ActivityItem, UpcomingMeetup, SkillGoal, CompletedActivity, Achievement } from '@/types';
import { mockMeetups } from './meetups';

export const mockFriendRequests: FriendRequest[] = [
  {
    id: 'r1',
    studentId: 's3',
    direction: 'incoming',
    message: 'Hi! I saw we both love music and you know Python — I would love to connect.',
    date: '2 hours ago',
  },
  {
    id: 'r2',
    studentId: 's6',
    direction: 'incoming',
    message: 'Fellow chess learner here! Maybe we could practice together sometime?',
    date: 'Yesterday',
  },
  {
    id: 'r3',
    studentId: 's8',
    direction: 'outgoing',
    message: 'Your sketching meetup looks amazing. Would love to be friends!',
    date: '3 days ago',
  },
  {
    id: 'r4',
    studentId: 's5',
    direction: 'outgoing',
    message: 'Heard you play guitar and want to learn Python — perfect swap!',
    date: '5 days ago',
  },
];

export const mockConversations: Conversation[] = [
  {
    id: 'c1',
    participantIds: ['me', 's2'],
    messages: [
      { id: 'cm1', conversationId: 'c1', senderId: 's2', text: 'Hey Alia! Are you joining the IELTS speaking circle on Thursday?', time: '10:24 AM' },
      { id: 'cm2', conversationId: 'c1', senderId: 'me', text: 'Hi Madina! Yes, I signed up yesterday. Are you hosting again?', time: '10:30 AM' },
      { id: 'cm3', conversationId: 'c1', senderId: 's2', text: 'I am! By the way, do you have 30 minutes this week to help me with pandas? I keep breaking my dataframe.', time: '10:32 AM' },
      { id: 'cm4', conversationId: 'c1', senderId: 'me', text: 'Haha of course. Wednesday evening works — and you can check my essay in return.', time: '10:35 AM' },
      { id: 'cm5', conversationId: 'c1', senderId: 's2', text: 'Deal. See you Wednesday at 6pm in the library!', time: '10:36 AM' },
    ],
  },
  {
    id: 'c2',
    participantIds: ['me', 's4'],
    messages: [
      { id: 'cm6', conversationId: 'c2', senderId: 's4', text: 'The hiking photos came out so good! Which one are you printing?', time: 'Yesterday' },
      { id: 'cm7', conversationId: 'c2', senderId: 'me', text: 'The one from the ridge with the fog. I can show you how I color-corrected it if you want.', time: 'Yesterday' },
      { id: 'cm8', conversationId: 'c2', senderId: 's4', text: 'Yes please! Also, want to co-host the next photo walk?', time: 'Yesterday' },
    ],
  },
  {
    id: 'c3',
    participantIds: ['me', 's7'],
    messages: [
      { id: 'cm9', conversationId: 'c3', senderId: 'me', text: 'Yerasyl, your Excel workshop saved my statistics grade. Thank you!', time: 'Monday' },
      { id: 'cm10', conversationId: 'c3', senderId: 's7', text: 'Glad it helped! Next session we can cover pivot tables if you are interested.', time: 'Monday' },
    ],
  },
  {
    id: 'c4',
    participantIds: ['me', 's1'],
    messages: [
      { id: 'cm11', conversationId: 'c4', senderId: 's1', text: 'Welcome to the football match group! Game is on Saturday at 4pm.', time: 'Tuesday' },
      { id: 'cm12', conversationId: 'c4', senderId: 'me', text: 'Count me in. Do I need to bring anything?', time: 'Tuesday' },
      { id: 'cm13', conversationId: 'c4', senderId: 's1', text: 'Just water and good mood. We have spare balls.', time: 'Tuesday' },
    ],
  },
];

export const mockUserStats: UserStats = {
  friends: 18,
  meetups: 12,
  skillsTaught: 7,
  skillsLearned: 4,
  hoursShared: 36,
  rating: 4.8,
  points: 1240,
  streak: 6,
};

export const mockNotifications: NotificationItem[] = [
  { id: 'n1', type: 'friend-request', text: 'Timur Baishev sent you a friend request', time: '2h ago', read: false },
  { id: 'n2', type: 'meetup', text: 'Madina Abenova invited you to "IELTS Speaking Practice Circle"', time: '4h ago', read: false },
  { id: 'n3', type: 'match', text: '3 new students match your skills and interests', time: 'Yesterday', read: false },
  { id: 'n4', type: 'achievement', text: 'You earned the "First Steps" badge', time: '2 days ago', read: true },
  { id: 'n5', type: 'message', text: 'New message from Aliya Nurkas', time: '3 days ago', read: true },
];

export const mockRecentActivity: ActivityItem[] = [
  { id: 'a1', type: 'friend', text: 'You and Yerasyl Otegen are now friends', time: '1 day ago' },
  { id: 'a2', type: 'skill', text: 'You completed a Python session with Madina Abenova', time: '2 days ago' },
  { id: 'a3', type: 'meetup', text: 'You joined "Hiking Trip: Big Almaty Peak"', time: '3 days ago' },
  { id: 'a4', type: 'achievement', text: 'You earned the "First Steps" badge', time: '4 days ago' },
  { id: 'a5', type: 'match', text: 'Your compatibility with Aisulu Karim jumped to 82%', time: '5 days ago' },
];

export const mockUpcomingMeetups: UpcomingMeetup[] = mockMeetups
  .filter((m) => m.attendees.includes('me'))
  .map((m) => ({
    meetupId: m.id,
    title: m.title,
    date: m.date,
    time: m.time,
    location: m.location,
    attendees: m.attendees.length,
  }));

export const mockGoals: SkillGoal[] = [
  { id: 'g1', skill: 'English (B2 → C1)', progress: 70, target: 100, milestone: 'Pass a mock IELTS speaking test', deadline: 'Feb 2027' },
  { id: 'g2', skill: 'Guitar basics', progress: 35, target: 100, milestone: 'Play 3 full chords cleanly', deadline: 'Jan 2027' },
  { id: 'g3', skill: 'Public Speaking', progress: 55, target: 100, milestone: 'Present at the student club', deadline: 'Mar 2027' },
];

export const mockCompletedActivities: CompletedActivity[] = [
  { id: 'ca1', title: 'Python for beginners — 3rd session', type: 'skill-exchange', date: 'Dec 12, 2026', partnerName: 'Madina Abenova' },
  { id: 'ca2', title: 'Morning Chess in the Park', type: 'meetup', date: 'Dec 7, 2026' },
  { id: 'ca3', title: 'English conversation practice', type: 'skill-exchange', date: 'Dec 3, 2026', partnerName: 'Aliya Nurkas' },
  { id: 'ca4', title: 'Set a goal: reach B2 in English', type: 'goal', date: 'Nov 28, 2026' },
  { id: 'ca5', title: 'Startup Ideas Brainstorm', type: 'meetup', date: 'Nov 21, 2026' },
];

export const mockAchievements: Achievement[] = [
  { id: 'ach1', name: 'First Steps', description: 'Complete your profile and add your first skill', icon: 'Sprout', earned: true, progress: 1, target: 1 },
  { id: 'ach2', name: 'Social Butterfly', description: 'Make 5 friends on Skillo', icon: 'Heart', earned: false, progress: 3, target: 5 },
  { id: 'ach3', name: 'Skill Mentor', description: 'Teach 5 skill sessions', icon: 'GraduationCap', earned: false, progress: 2, target: 5 },
  { id: 'ach4', name: 'Curious Mind', description: 'Learn 3 new skills', icon: 'Lightbulb', earned: false, progress: 1, target: 3 },
  { id: 'ach5', name: 'Community Builder', description: 'Join 10 meetups', icon: 'Users', earned: false, progress: 6, target: 10 },
  { id: 'ach6', name: 'Explorer', description: 'Attend meetups in 4 different categories', icon: 'Compass', earned: false, progress: 3, target: 4 },
  { id: 'ach7', name: 'Streak Keeper', description: 'Be active 7 days in a row', icon: 'Flame', earned: false, progress: 6, target: 7 },
  { id: 'ach8', name: 'Rising Star', description: 'Earn 2,000 Skillo points', icon: 'Star', earned: false, progress: 1240, target: 2000 },
];
