export type ScheduleType = '업무' | '식사' | '사적 약속' | '운동' | '여가생활' | '게임' | '공부';

export type ScheduleMode = 'fixed' | 'flexible'; // 고정/유동

export interface Schedule {
  id: string;
  title: string;
  dateTime: string; // ISO string
  type: ScheduleType;
  duration: number; // in minutes
  mode: ScheduleMode;
  // For fixed schedules
  isRecurring?: boolean;
  recurringDays?: number[]; // 0-6 (일-토)
  startDate?: string; // ISO string
  endDate?: string; // ISO string
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
}

export interface PreferenceData {
  [key: string]: number[][]; // type -> [7 days][48 half-hour slots]
}

export interface RecommendationRequest {
  type: ScheduleType;
  frequency?: string; // e.g., "주 3회", "매일"
  duration?: number;
  preferredTime?: string; // e.g., "아침", "저녁"
}

export interface RecommendedSlot {
  dateTime: string;
  score: number;
  dayOfWeek: number;
  timeSlot: number;
}