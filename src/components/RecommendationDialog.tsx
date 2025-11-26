import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Checkbox } from './ui/checkbox';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Sparkles, RefreshCw, Check, X, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import type { Schedule, ScheduleType, ScheduleMode, PreferenceData, RecommendedSlot } from '../types';
import { parseNaturalLanguageToSchedule, type ParsedScheduleRequest } from '../utils/llm';

interface RecommendationDialogProps {
  open: boolean;
  onClose: () => void;
  preferences: PreferenceData;
  schedules: Schedule[];
  onAcceptRecommendation: (schedule: Omit<Schedule, 'id'>) => void;
  updatePreference: (type: ScheduleType, dayOfWeek: number, timeSlot: number) => void;
}

const SCHEDULE_TYPES: ScheduleType[] = ['업무', '식사', '사적 약속', '운동', '여가생활', '게임', '공부'];
const DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const SHORT_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// Generate time options in 30-minute intervals
const generateTimeOptions = () => {
  const options = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute of [0, 30]) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      const label = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      options.push({ value: timeStr, label });
    }
  }
  return options;
};

const TIME_OPTIONS = generateTimeOptions();

type DialogStep = 'input' | 'confirm' | 'recommendations';

export function RecommendationDialog({
  open,
  onClose,
  preferences,
  schedules,
  onAcceptRecommendation,
  updatePreference,
}: RecommendationDialogProps) {
  const [step, setStep] = useState<DialogStep>('input');
  const [prompt, setPrompt] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedScheduleRequest | null>(null);
  
  // Editable fields from parsed data
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ScheduleType>('운동');
  const [mode, setMode] = useState<ScheduleMode>('flexible');
  const [frequency, setFrequency] = useState('2');
  const [duration, setDuration] = useState('60');
  
  // For flexible schedules
  const [specificDate, setSpecificDate] = useState('');
  
  // For fixed schedules
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [recurringDays, setRecurringDays] = useState<number[]>([]);
  
  const [recommendations, setRecommendations] = useState<RecommendedSlot[]>([]);
  const [processing, setProcessing] = useState(false);

  // Reset dialog state when opening
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
      // Reset state after dialog closes
      setTimeout(() => {
        setStep('input');
        setPrompt('');
        setParsing(false);
        setParsedData(null);
        setTitle('');
        setType('운동');
        setMode('flexible');
        setFrequency('2');
        setDuration('60');
        setSpecificDate('');
        setStartDate('');
        setEndDate('');
        setRecurringDays([]);
        setRecommendations([]);
        setProcessing(false);
      }, 200);
    }
  };

  const handleParsePrompt = async () => {
    if (!prompt.trim()) return;
    
    setParsing(true);
    try {
      const parsed = await parseNaturalLanguageToSchedule(prompt);
      setParsedData(parsed);
      
      // Fill in the form fields with parsed data
      setType(parsed.type);
      setMode(parsed.mode);
      setFrequency(parsed.frequency);
      setDuration(parsed.duration);
      setTitle(parsed.title || `${parsed.type} 일정`);
      
      if (parsed.mode === 'flexible') {
        setSpecificDate(parsed.specificDate || '');
      } else {
        setStartDate(parsed.startDate || '');
        setEndDate(parsed.endDate || '');
        setRecurringDays(parsed.recurringDays || []);
      }
      
      // Move to confirm step
      setStep('confirm');
    } catch (error) {
      console.error('Failed to parse prompt:', error);
    } finally {
      setParsing(false);
    }
  };

  const toggleRecurringDay = (day: number) => {
    setRecurringDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day].sort()
    );
  };

  const generateRecommendations = () => {
    setProcessing(true);
    
    setTimeout(() => {
      const numRecommendations = parseInt(frequency);
      const preferenceVector = preferences[type] || Array(7).fill(null).map(() => Array(48).fill(0));
      
      // Find best slots based on preferences and existing schedules
      const slots: Array<{ dayOfWeek: number; timeSlot: number; score: number }> = [];
      
      for (let day = 0; day < 7; day++) {
        for (let slot = 0; slot < 48; slot++) {
          // Skip past times for current week
          const today = new Date();
          const dayOfWeek = today.getDay();
          const currentHour = today.getHours();
          const currentSlot = currentHour * 2 + (today.getMinutes() >= 30 ? 1 : 0);
          
          if (day === dayOfWeek && slot <= currentSlot) continue;
          
          // Calculate base preference score
          let score = preferenceVector[day][slot];
          
          // Apply preferred time bonuses from parsed data
          if (parsedData?.preferredTime) {
            if (parsedData.preferredTime === '아침' && slot >= 12 && slot <= 20) { // 6:00-10:00
              score += 15;
            } else if (parsedData.preferredTime === '점심' && slot >= 24 && slot <= 28) { // 12:00-14:00
              score += 15;
            } else if (parsedData.preferredTime === '저녁' && slot >= 36 && slot <= 44) { // 18:00-22:00
              score += 15;
            }
          }
          
          // Add bonus for weekends for certain types
          if ((day === 0 || day === 6) && ['운동', '여가생활', '게임'].includes(type)) {
            score += 5;
          }
          
          // Add bonus for lunch time for meals
          if (type === '식사' && slot >= 24 && slot <= 28) { // 12:00-14:00
            score += 10;
          }
          
          // Add bonus for work hours for work
          if (type === '업무' && slot >= 18 && slot <= 36 && day >= 1 && day <= 5) { // 9:00-18:00 weekdays
            score += 10;
          }
          
          // Add bonus for evening for games and leisure
          if (['게임', '여가생활'].includes(type) && slot >= 38 && slot <= 44) { // 19:00-22:00
            score += 8;
          }
          
          // Check if slot is already occupied
          const hour = Math.floor(slot / 2);
          const minute = (slot % 2) * 30;
          const targetDate = new Date(today);
          // Calculate future date within the next month
          const daysUntilTarget = (day - dayOfWeek + 7) % 7;
          targetDate.setDate(today.getDate() + (daysUntilTarget === 0 ? 7 : daysUntilTarget));
          targetDate.setHours(hour, minute, 0, 0);
          
          const isOccupied = schedules.some(schedule => {
            const scheduleDate = new Date(schedule.dateTime);
            const scheduleDateStr = scheduleDate.toDateString();
            const targetDateStr = targetDate.toDateString();
            
            if (scheduleDateStr !== targetDateStr) return false;
            
            const scheduleStart = scheduleDate.getHours() * 60 + scheduleDate.getMinutes();
            const scheduleEnd = scheduleStart + schedule.duration;
            const targetTime = hour * 60 + minute;
            
            return targetTime >= scheduleStart && targetTime < scheduleEnd;
          });
          
          if (!isOccupied) {
            slots.push({ dayOfWeek: day, timeSlot: slot, score });
          }
        }
      }
      
      // Sort by score and get top recommendations
      slots.sort((a, b) => b.score - a.score);
      const topSlots = slots.slice(0, numRecommendations);
      
      // Convert to actual dates
      const today = new Date();
      const currentDayOfWeek = today.getDay();
      
      const recommendedSlots: RecommendedSlot[] = topSlots.map(slot => {
        const daysUntilTarget = (slot.dayOfWeek - currentDayOfWeek + 7) % 7;
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + (daysUntilTarget === 0 ? 7 : daysUntilTarget));
        
        const hour = Math.floor(slot.timeSlot / 2);
        const minute = (slot.timeSlot % 2) * 30;
        targetDate.setHours(hour, minute, 0, 0);
        
        return {
          dateTime: targetDate.toISOString(),
          score: slot.score,
          dayOfWeek: slot.dayOfWeek,
          timeSlot: slot.timeSlot,
        };
      });
      
      setRecommendations(recommendedSlots);
      setStep('recommendations');
      setProcessing(false);
    }, 1000);
  };

  const handleAccept = (slot: RecommendedSlot) => {
    const schedule = {
      title: title || `${type} 일정`,
      dateTime: slot.dateTime,
      type,
      duration: parseInt(duration),
      mode: 'flexible' as const,
    };
    
    onAcceptRecommendation(schedule);
    updatePreference(type, slot.dayOfWeek, slot.timeSlot);
    
    // Remove accepted recommendation
    setRecommendations(prev => prev.filter(r => r.dateTime !== slot.dateTime));
  };

  const handleReject = (slot: RecommendedSlot) => {
    // Decrease preference for rejected slot
    const currentPreference = preferences[type]?.[slot.dayOfWeek]?.[slot.timeSlot] || 0;
    if (currentPreference > 0) {
      preferences[type][slot.dayOfWeek][slot.timeSlot] = Math.max(0, currentPreference - 1);
    }
    
    // Remove rejected recommendation
    setRecommendations(prev => prev.filter(r => r.dateTime !== slot.dateTime));
    
    // Generate new recommendation
    if (recommendations.length === 1) {
      generateRecommendations();
    }
  };

  const formatDateTime = (dateTime: string) => {
    const date = new Date(dateTime);
    const dayName = DAYS[date.getDay()];
    const dateStr = `${date.getMonth() + 1}월 ${date.getDate()}일`;
    const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    return `${dateStr} (${dayName}) ${timeStr}`;
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            AI 일정 추천
            {step === 'confirm' && ' - 내용 확인'}
            {step === 'recommendations' && ' - 추천 결과'}
          </DialogTitle>
          <DialogDescription>
            {step === 'input' && '자연어로 원하는 일정을 입력하세요'}
            {step === 'confirm' && 'AI가 분석한 내용을 확인하고 수정할 수 있습니다'}
            {step === 'recommendations' && '학습된 패턴을 기반으로 최적의 시간대를 추천합니다'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Step 1: Natural Language Input */}
          {step === 'input' && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="prompt">자연어 입력</Label>
                <div className="space-y-2">
                  <Input
                    id="prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="예: 주 3회 아침 운동 일정 추천해줘"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !parsing) {
                        handleParsePrompt();
                      }
                    }}
                    disabled={parsing}
                  />
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>💡 입력 예시:</p>
                    <ul className="list-disc list-inside space-y-0.5 ml-2">
                      <li>"주 3회 저녁에 1시간 운동 일정"</li>
                      <li>"매일 아침 30분 공부"</li>
                      <li>"주 2회 점심시간 식사 약속"</li>
                    </ul>
                  </div>
                </div>
              </div>

              <Button 
                onClick={handleParsePrompt} 
                className="w-full"
                disabled={!prompt.trim() || parsing}
              >
                {parsing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    AI가 분석 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    AI로 분석하기
                  </>
                )}
              </Button>
            </>
          )}

          {/* Step 2: Confirm Parsed Data */}
          {step === 'confirm' && (
            <>
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="text-sm mb-1 text-indigo-900">AI 분석 결과</h4>
                    <p className="text-xs text-indigo-700">
                      입력: "{prompt}"
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="confirm-title">일정 이름</Label>
                  <Input
                    id="confirm-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="회의, 점심, 운동 등"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="confirm-type">일정 형태</Label>
                  <Select value={type} onValueChange={(value) => setType(value as ScheduleType)}>
                    <SelectTrigger id="confirm-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SCHEDULE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3">
                  <Label>일정 모드</Label>
                  <RadioGroup value={mode} onValueChange={(value) => setMode(value as ScheduleMode)}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="flexible" id="rec-flexible" />
                      <Label htmlFor="rec-flexible" className="cursor-pointer">
                        유동 (일회성 일정)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="fixed" id="rec-fixed" />
                      <Label htmlFor="rec-fixed" className="cursor-pointer">
                        고정 (반복 일정)
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {mode === 'flexible' ? (
                  <>
                    <div className="grid gap-2">
                      <Label htmlFor="confirm-frequency">주당 횟수</Label>
                      <Select value={frequency} onValueChange={setFrequency}>
                        <SelectTrigger id="confirm-frequency">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                            <SelectItem key={num} value={num.toString()}>
                              주 {num}회
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {specificDate && (
                      <div className="grid gap-2">
                        <Label htmlFor="confirm-specific-date">특정 날짜 (선택사항)</Label>
                        <Input
                          id="confirm-specific-date"
                          type="date"
                          value={specificDate}
                          onChange={(e) => setSpecificDate(e.target.value)}
                        />
                      </div>
                    )}

                    <div className="grid gap-2">
                      <Label htmlFor="confirm-duration">소요 시간 (분)</Label>
                      <Select value={duration} onValueChange={setDuration}>
                        <SelectTrigger id="confirm-duration">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="30">30분</SelectItem>
                          <SelectItem value="60">1시간</SelectItem>
                          <SelectItem value="90">1시간 30분</SelectItem>
                          <SelectItem value="120">2시간</SelectItem>
                          <SelectItem value="180">3시간</SelectItem>
                          <SelectItem value="240">4시간</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="confirm-start-date">시작 일자</Label>
                        <Input
                          id="confirm-start-date"
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="confirm-end-date">종료 일자</Label>
                        <Input
                          id="confirm-end-date"
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label>반복 요일</Label>
                      <div className="flex flex-wrap gap-2">
                        {SHORT_DAYS.map((day, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Checkbox
                              id={`rec-day-${index}`}
                              checked={recurringDays.includes(index)}
                              onCheckedChange={() => toggleRecurringDay(index)}
                            />
                            <Label 
                              htmlFor={`rec-day-${index}`} 
                              className="cursor-pointer"
                            >
                              {day}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="confirm-duration-fixed">소요 시간 (분)</Label>
                      <Select value={duration} onValueChange={setDuration}>
                        <SelectTrigger id="confirm-duration-fixed">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="30">30분</SelectItem>
                          <SelectItem value="60">1시간</SelectItem>
                          <SelectItem value="90">1시간 30분</SelectItem>
                          <SelectItem value="120">2시간</SelectItem>
                          <SelectItem value="180">3시간</SelectItem>
                          <SelectItem value="240">4시간</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                {parsedData?.preferredTime && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-900">
                      ✓ 선호 시간대: <strong>{parsedData.preferredTime}</strong> (추천 시 반영됩니다)
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setStep('input')}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  이전
                </Button>
                <Button 
                  onClick={generateRecommendations}
                  disabled={
                    processing || 
                    !title ||
                    (mode === 'fixed' && (!startDate || !endDate || recurringDays.length === 0))
                  }
                  className="flex-1"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      추천 생성 중...
                    </>
                  ) : (
                    <>
                      확인 및 추천 받기
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </>
          )}

          {/* Step 3: Recommendations */}
          {step === 'recommendations' && (
            <>
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <h4 className="text-sm mb-2 text-indigo-900">요청하신 일정</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div className="text-muted-foreground">제목:</div>
                      <div>{title}</div>
                      <div className="text-muted-foreground">형태:</div>
                      <div>{type}</div>
                      <div className="text-muted-foreground">빈도:</div>
                      <div>주 {frequency}회</div>
                      <div className="text-muted-foreground">소요시간:</div>
                      <div>{duration}분</div>
                    </div>
                  </div>
                </div>
              </div>

              {recommendations.length > 0 ? (
                <div>
                  <h3 className="mb-4 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    AI 추천 시간대
                  </h3>
                  <div className="grid gap-3">
                    {recommendations.map((rec, index) => (
                      <Card key={rec.dateTime} className="p-4 hover:border-indigo-300 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline">추천 {index + 1}</Badge>
                              {rec.score > 10 && (
                                <Badge className="bg-indigo-100 text-indigo-900">
                                  선호 시간대
                                </Badge>
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {formatDateTime(rec.dateTime)}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleAccept(rec)}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              수락
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleReject(rec)}
                            >
                              <X className="w-4 h-4 mr-1" />
                              거절
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>추천 가능한 시간대가 없습니다.</p>
                  <p className="text-sm mt-2">조건을 변경하거나 기존 일정을 조정해보세요.</p>
                </div>
              )}

              <div className="flex gap-2 border-t pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setStep('confirm');
                    setRecommendations([]);
                  }}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  조건 수정
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleOpenChange.bind(null, false)}
                  className="flex-1"
                >
                  닫기
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}