export type Language = 'en' | 'ru' | 'kk';

export interface Student {
  id: string;
  name: string;
  university: string;
  degree: string;
  year: number;
  avatarUrl: string;
  bio: string;
  interests: string[];
  skillsToTeach: string[];
  skillsToLearn: string[];
  format: '' | 'Online' | 'In person' | 'Both';
  availability: string[];
  connections: number;
}

export type MeetupCategory = 'Study' | 'Sports' | 'Arts' | 'Tech' | 'Culture' | 'Social';

export interface Meetup {
  id: string;
  title: string;
  description: string;
  category: MeetupCategory;
  date: string;
  time: string;
  location: string;
  hostId: string;
  attendees: string[];
  capacity: number;
}

export type FriendRequestStatus = 'incoming' | 'outgoing';

export interface FriendRequest {
  id: string;
  studentId: string;
  direction: FriendRequestStatus;
  message: string;
  date: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  messages: Message[];
}

export interface SkillGoal {
  id: string;
  skill: string;
  progress: number;
  target: number;
  milestone: string;
  deadline: string;
}

export interface CompletedActivity {
  id: string;
  title: string;
  type: 'skill-exchange' | 'meetup' | 'goal';
  date: string;
  partnerName?: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  progress: number;
  target: number;
}

export interface UserStats {
  friends: number;
  meetups: number;
  skillsTaught: number;
  skillsLearned: number;
  hoursShared: number;
  rating: number;
  points: number;
  streak: number;
}

export interface NotificationItem {
  id: string;
  type: 'friend-request' | 'meetup' | 'message' | 'achievement' | 'match';
  text: string;
  time: string;
  read: boolean;
}

export interface ActivityItem {
  id: string;
  type: 'match' | 'friend' | 'meetup' | 'skill' | 'achievement';
  text: string;
  time: string;
}

export interface UpcomingMeetup {
  meetupId: string;
  title: string;
  date: string;
  time: string;
  location: string;
  attendees: number;
}

export type AdminTab = 'overview' | 'users' | 'meetups' | 'categories' | 'reports';

export type DegreeLevel = 'bachelor' | 'master' | 'phd' | 'other';

interface Education {
  degreeLevel: DegreeLevel | '';
  major: string;
}

export type ProfileFields = Omit<Student, 'id' | 'avatarUrl' | 'connections' | 'degree'> & Education;

export interface AccountProfile extends Student, Education {
  avatarPath: string;
  setupComplete: boolean;
  revision: number;
}

export interface DiscoverStudent extends Omit<Student, 'connections'>, Education {}

export type FriendshipAction = 'send' | 'accept' | 'decline' | 'cancel' | 'remove';

export type FriendshipPeer = Pick<DiscoverStudent,
  'id' | 'name' | 'university' | 'degree' | 'degreeLevel' | 'major' | 'year' | 'avatarUrl'>;

export interface Friendship {
  id: string;
  status: 'pending' | 'accepted';
  direction: 'incoming' | 'outgoing';
  createdAt: string;
  peer: FriendshipPeer;
}
