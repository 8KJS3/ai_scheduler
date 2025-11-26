import type { ScheduleType, ScheduleMode } from '../types';

export interface ParsedScheduleRequest {
  type: ScheduleType;
  mode: ScheduleMode; // 'flexible' or 'fixed'
  frequency: string; // e.g., "2" for 주 2회
  duration: string; // e.g., "60" for 60분
  title?: string; // optional extracted title
  preferredTime?: string; // e.g., "아침", "저녁", "점심"
  // For fixed schedules
  recurringDays?: number[]; // e.g., [1, 3, 5] for 월, 수, 금
  startDate?: string; // ISO date string
  endDate?: string; // ISO date string
  // For flexible schedules
  specificDate?: string; // ISO date string if user specified a date
}

/**
 * LLM API를 호출하여 자연어를 파싱합니다.
 * 실제 환경에서는 OpenAI API 등을 사용하지만, 
 * 여기서는 mock implementation을 제공합니다.
 */
export async function parseNaturalLanguageToSchedule(
  prompt: string
): Promise<ParsedScheduleRequest> {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Mock LLM parsing logic
  // 실제로는 다음과 같이 OpenAI API를 호출합니다:
  /*
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${YOUR_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `당신은 일정 추천 시스템의 자연어 파싱 도우미입니다. 
사용자의 요청을 분석하여 다음 형식의 JSON을 반환하세요:
{
  "type": "업무" | "식사" | "사적 약속" | "운동" | "여가생활" | "게임" | "공부",
  "mode": "flexible" | "fixed",
  "frequency": "1" ~ "7" (주당 횟수),
  "duration": "30" | "60" | "90" | "120" | "180" | "240" (분 단위),
  "title": "추출된 일정 제목 (선택)",
  "preferredTime": "아침" | "점심" | "저녁" | null (선택),
  "recurringDays": [0-6] (고정 일정인 경우, 일-토),
  "startDate": "YYYY-MM-DD" (선택),
  "endDate": "YYYY-MM-DD" (선택),
  "specificDate": "YYYY-MM-DD" (유동 일정에서 특정 날짜 지정 시)
}`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
    }),
  });
  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
  */

  // Mock parsing logic for demonstration
  const lowerPrompt = prompt.toLowerCase();
  
  // Extract schedule type
  let type: ScheduleType = '운동';
  const typeKeywords: [ScheduleType, string[]][] = [
    ['업무', ['업무', '일', '회의', '미팅', '작업']],
    ['식사', ['식사', '밥', '점심', '저녁', '아침']],
    ['사적 약속', ['약속', '만남', '데이트', '친구']],
    ['운동', ['운동', '헬스', '러닝', '요가', '수영', '조깅', '피트니스']],
    ['여가생활', ['여가', '취미', '영화', '산책', '독서']],
    ['게임', ['게임', '게이밍', '플레이']],
    ['공부', ['공부', '학습', '강의', '수업', '독학']],
  ];
  
  for (const [t, keywords] of typeKeywords) {
    if (keywords.some(kw => lowerPrompt.includes(kw))) {
      type = t;
      break;
    }
  }

  // Determine mode: fixed (반복) or flexible (일회성)
  let mode: ScheduleMode = 'flexible';
  const fixedKeywords = ['매주', '반복', '정기', '고정', '주마다', '매번'];
  if (fixedKeywords.some(kw => lowerPrompt.includes(kw))) {
    mode = 'fixed';
  }
  // If frequency > 1, it's likely a recurring schedule
  const freqMatch = lowerPrompt.match(/주\s*(\d+)\s*회|(\d+)\s*회/);
  if (freqMatch) {
    const freq = parseInt(freqMatch[1] || freqMatch[2]);
    if (freq > 1) {
      mode = 'fixed';
    }
  }

  // Extract frequency (주당 횟수)
  let frequency = '2';
  if (freqMatch) {
    if (lowerPrompt.includes('매일') || lowerPrompt.includes('하루')) {
      frequency = '7';
    } else {
      frequency = (freqMatch[1] || freqMatch[2] || '2');
    }
  } else if (lowerPrompt.includes('매일') || lowerPrompt.includes('하루')) {
    frequency = '7';
  } else if (mode === 'flexible') {
    frequency = '1'; // 일회성은 1회
  }

  // Extract duration
  let duration = '60';
  const durationMatch = lowerPrompt.match(/(\d+)\s*분|(\d+\.?\d*)\s*시간/);
  if (durationMatch) {
    if (durationMatch[2]) {
      // 시간 단위
      const hours = parseFloat(durationMatch[2]);
      duration = String(Math.round(hours * 60));
    } else if (durationMatch[1]) {
      // 분 단위
      duration = durationMatch[1];
    }
  }
  
  // Normalize duration to common values
  const durationNum = parseInt(duration);
  if (durationNum <= 30) duration = '30';
  else if (durationNum <= 60) duration = '60';
  else if (durationNum <= 90) duration = '90';
  else if (durationNum <= 120) duration = '120';
  else if (durationNum <= 180) duration = '180';
  else duration = '240';

  // Extract title (optional)
  let title: string | undefined;
  const titleMatch = prompt.match(/['"]([^'"]+)['"]/);
  if (titleMatch) {
    title = titleMatch[1];
  }

  // Extract preferred time
  let preferredTime: string | undefined;
  if (lowerPrompt.includes('아침')) preferredTime = '아침';
  else if (lowerPrompt.includes('점심')) preferredTime = '점심';
  else if (lowerPrompt.includes('저녁') || lowerPrompt.includes('밤')) preferredTime = '저녁';

  // Extract recurring days for fixed schedules
  let recurringDays: number[] | undefined;
  if (mode === 'fixed') {
    recurringDays = [];
    const dayKeywords: [number, string[]][] = [
      [0, ['일요일', '일']],
      [1, ['월요일', '월']],
      [2, ['화요일', '화']],
      [3, ['수요일', '수']],
      [4, ['목요일', '목']],
      [5, ['금요일', '금']],
      [6, ['토요일', '토']],
    ];
    
    for (const [day, keywords] of dayKeywords) {
      if (keywords.some(kw => lowerPrompt.includes(kw))) {
        recurringDays.push(day);
      }
    }
    
    // If no specific days mentioned, suggest based on frequency
    if (recurringDays.length === 0) {
      const freq = parseInt(frequency);
      if (freq === 7) {
        recurringDays = [0, 1, 2, 3, 4, 5, 6]; // 매일
      } else if (freq === 5) {
        recurringDays = [1, 2, 3, 4, 5]; // 평일
      } else if (freq === 3) {
        recurringDays = [1, 3, 5]; // 월, 수, 금
      } else if (freq === 2) {
        recurringDays = [2, 4]; // 화, 목
      } else {
        recurringDays = [1]; // Default to Monday
      }
    }
  }

  // Extract dates
  let startDate: string | undefined;
  let endDate: string | undefined;
  let specificDate: string | undefined;
  
  const today = new Date();
  
  if (mode === 'fixed') {
    // Default to today and 1 month later for fixed schedules
    startDate = today.toISOString().split('T')[0];
    const oneMonthLater = new Date(today);
    oneMonthLater.setMonth(today.getMonth() + 1);
    endDate = oneMonthLater.toISOString().split('T')[0];
    
    // Check for date mentions
    const monthMatch = lowerPrompt.match(/(\d+)월/);
    if (monthMatch) {
      const month = parseInt(monthMatch[1]) - 1;
      startDate = new Date(today.getFullYear(), month, 1).toISOString().split('T')[0];
      endDate = new Date(today.getFullYear(), month + 1, 0).toISOString().split('T')[0];
    }
  } else {
    // For flexible, check if specific date is mentioned
    if (lowerPrompt.includes('오늘')) {
      specificDate = today.toISOString().split('T')[0];
    } else if (lowerPrompt.includes('내일')) {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      specificDate = tomorrow.toISOString().split('T')[0];
    } else if (lowerPrompt.includes('다음주')) {
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);
      specificDate = nextWeek.toISOString().split('T')[0];
    }
  }

  return {
    type,
    mode,
    frequency,
    duration,
    title,
    preferredTime,
    recurringDays,
    startDate,
    endDate,
    specificDate,
  };
}