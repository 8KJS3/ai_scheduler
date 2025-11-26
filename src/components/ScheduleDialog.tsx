import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import type { Schedule, ScheduleType, ScheduleMode } from '../types';

interface ScheduleDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (schedule: Omit<Schedule, 'id'> | Schedule) => void;
  editingSchedule: Schedule | null;
}

const SCHEDULE_TYPES: ScheduleType[] = ['업무', '식사', '사적 약속', '운동', '여가생활', '게임', '공부'];
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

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

export function ScheduleDialog({ open, onClose, onSave, editingSchedule }: ScheduleDialogProps) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<ScheduleMode>('flexible');
  const [type, setType] = useState<ScheduleType>('업무');
  
  // For flexible schedules
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState('60');
  
  // For fixed schedules
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [recurringDays, setRecurringDays] = useState<number[]>([]);

  useEffect(() => {
    if (editingSchedule) {
      setTitle(editingSchedule.title);
      setMode(editingSchedule.mode);
      setType(editingSchedule.type);
      
      if (editingSchedule.mode === 'flexible') {
        const dateObj = new Date(editingSchedule.dateTime);
        setDate(dateObj.toISOString().split('T')[0]);
        setTime(`${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`);
        setDuration(editingSchedule.duration.toString());
      } else {
        // Fixed schedule
        setStartDate(editingSchedule.startDate?.split('T')[0] || '');
        setEndDate(editingSchedule.endDate?.split('T')[0] || '');
        setStartTime(editingSchedule.startTime || '');
        setEndTime(editingSchedule.endTime || '');
        setRecurringDays(editingSchedule.recurringDays || []);
      }
    } else {
      // Reset to defaults
      setTitle('');
      setMode('flexible');
      setType('업무');
      
      const now = new Date();
      setDate(now.toISOString().split('T')[0]);
      setTime('09:00');
      setDuration('60');
      
      setStartDate(now.toISOString().split('T')[0]);
      const oneMonthLater = new Date(now);
      oneMonthLater.setMonth(now.getMonth() + 1);
      setEndDate(oneMonthLater.toISOString().split('T')[0]);
      setStartTime('09:00');
      setEndTime('10:00');
      setRecurringDays([]);
    }
  }, [editingSchedule, open]);

  const toggleRecurringDay = (day: number) => {
    setRecurringDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day].sort()
    );
  };

  const calculateDuration = (start: string, end: string) => {
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);
    return (endHour * 60 + endMin) - (startHour * 60 + startMin);
  };

  const generateFixedSchedules = () => {
    const schedules: Omit<Schedule, 'id'>[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Generate schedules for each day in the range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dayOfWeek = d.getDay();
      
      // Check if this day is in the recurring days
      if (recurringDays.includes(dayOfWeek)) {
        const [hour, minute] = startTime.split(':').map(Number);
        const scheduleDate = new Date(d);
        scheduleDate.setHours(hour, minute, 0, 0);
        
        schedules.push({
          title,
          dateTime: scheduleDate.toISOString(),
          type,
          duration: calculateDuration(startTime, endTime),
          mode: 'fixed',
          isRecurring: true,
          recurringDays,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          startTime,
          endTime,
        });
      }
    }
    
    return schedules;
  };

  const handleSave = () => {
    if (!title) return;

    if (mode === 'flexible') {
      if (!date || !time) return;
      
      const dateTime = new Date(`${date}T${time}`);
      const schedule = {
        ...(editingSchedule ? { id: editingSchedule.id } : {}),
        title,
        dateTime: dateTime.toISOString(),
        type,
        duration: parseInt(duration),
        mode: 'flexible' as ScheduleMode,
      };

      onSave(schedule as any);
    } else {
      // Fixed schedule
      if (!startDate || !endDate || !startTime || !endTime || recurringDays.length === 0) {
        alert('모든 필드를 입력해주세요.');
        return;
      }
      
      const fixedSchedules = generateFixedSchedules();
      fixedSchedules.forEach(schedule => onSave(schedule));
    }
    
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingSchedule ? '일정 수정' : '일정 추가'}
          </DialogTitle>
          <DialogDescription>
            일정의 세부 정보를 입력하세요. AI가 당신의 패턴을 학습합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">일정 이름</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="회의, 점심, 운동 등"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="type">일정 형태</Label>
            <Select value={type} onValueChange={(value) => setType(value as ScheduleType)}>
              <SelectTrigger id="type">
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
                <RadioGroupItem value="flexible" id="flexible" />
                <Label htmlFor="flexible" className="cursor-pointer">
                  유동 (일회성 일정)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="fixed" id="fixed" />
                <Label htmlFor="fixed" className="cursor-pointer">
                  고정 (반복 일정)
                </Label>
              </div>
            </RadioGroup>
          </div>

          {mode === 'flexible' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="date">날짜</Label>
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="time">시작 시간</Label>
                  <Select value={time} onValueChange={setTime}>
                    <SelectTrigger id="time">
                      <SelectValue placeholder="시간 선택" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {TIME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="duration">소요 시간 (분)</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger id="duration">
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
                  <Label htmlFor="startDate">시작 일자</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="endDate">종료 일자</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startTime">시작 시간</Label>
                  <Select value={startTime} onValueChange={setStartTime}>
                    <SelectTrigger id="startTime">
                      <SelectValue placeholder="시간 선택" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {TIME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="endTime">종료 시간</Label>
                  <Select value={endTime} onValueChange={setEndTime}>
                    <SelectTrigger id="endTime">
                      <SelectValue placeholder="시간 선택" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {TIME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label>반복 요일</Label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${index}`}
                        checked={recurringDays.includes(index)}
                        onCheckedChange={() => toggleRecurringDay(index)}
                      />
                      <Label 
                        htmlFor={`day-${index}`} 
                        className="cursor-pointer"
                      >
                        {day}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={
              !title || 
              (mode === 'flexible' && (!date || !time)) ||
              (mode === 'fixed' && (!startDate || !endDate || !startTime || !endTime || recurringDays.length === 0))
            }
          >
            {editingSchedule ? '수정' : '추가'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}