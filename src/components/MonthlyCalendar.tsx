import { useMemo, useState } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ScheduleDetailDialog } from './ScheduleDetailDialog';
import type { Schedule } from '../types';

interface MonthlyCalendarProps {
  schedules: Schedule[];
  onEditSchedule: (schedule: Schedule) => void;
  onDeleteSchedule: (id: string) => void;
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

const TYPE_COLORS: Record<string, string> = {
  '업무': 'bg-blue-200 text-blue-950',
  '식사': 'bg-orange-200 text-orange-950',
  '사적 약속': 'bg-pink-200 text-pink-950',
  '운동': 'bg-green-200 text-green-950',
  '여가생활': 'bg-purple-200 text-purple-950',
  '게임': 'bg-indigo-200 text-indigo-950',
  '공부': 'bg-yellow-200 text-yellow-950',
};

export function MonthlyCalendar({ schedules, onEditSchedule, onDeleteSchedule }: MonthlyCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);

  const { year, month, daysInMonth, firstDayOfMonth } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    
    return { year, month, daysInMonth, firstDayOfMonth };
  }, [currentDate]);

  const calendarDays = useMemo(() => {
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    return days;
  }, [daysInMonth, firstDayOfMonth]);

  const getSchedulesForDay = (day: number) => {
    if (!day) return [];
    
    const targetDate = new Date(year, month, day);
    return schedules.filter(schedule => {
      const scheduleDate = new Date(schedule.dateTime);
      return (
        scheduleDate.getDate() === targetDate.getDate() &&
        scheduleDate.getMonth() === targetDate.getMonth() &&
        scheduleDate.getFullYear() === targetDate.getFullYear()
      );
    });
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const isToday = (day: number) => {
    if (!day) return false;
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };

  return (
    <>
      <Card className="p-6 bg-white shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <h2>
              {year}년 {month + 1}월
            </h2>
            <Button variant="outline" size="sm" onClick={goToToday}>
              오늘
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={goToPreviousMonth}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={goToNextMonth}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="border rounded-lg overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-7 bg-gray-50 border-b">
            {DAYS.map((day, index) => (
              <div
                key={day}
                className={`p-3 text-center ${
                  index === 0 ? 'text-red-600' : index === 6 ? 'text-blue-600' : ''
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 auto-rows-fr">
            {calendarDays.map((day, index) => {
              const daySchedules = day ? getSchedulesForDay(day) : [];
              
              return (
                <div
                  key={index}
                  className={`min-h-[120px] border-b border-r p-2 ${
                    !day ? 'bg-gray-50' : ''
                  } ${isToday(day || 0) ? 'bg-blue-50' : ''}`}
                >
                  {day && (
                    <>
                      <div className={`text-sm mb-2 ${isToday(day) ? 'text-blue-600' : 'text-muted-foreground'}`}>
                        {day}
                      </div>
                      <div className="space-y-1">
                        {daySchedules.slice(0, 3).map((schedule) => (
                          <div
                            key={schedule.id}
                            className={`text-xs px-2 py-1 rounded cursor-pointer hover:opacity-80 transition-opacity truncate ${
                              TYPE_COLORS[schedule.type] || 'bg-gray-100 text-gray-900'
                            }`}
                            onClick={() => setSelectedSchedule(schedule)}
                          >
                            {schedule.title}
                          </div>
                        ))}
                        {daySchedules.length > 3 && (
                          <div className="text-xs text-muted-foreground px-2">
                            +{daySchedules.length - 3}개 더보기
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(TYPE_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded ${color}`}></div>
              <span className="text-sm">{type}</span>
            </div>
          ))}
        </div>
      </Card>

      <ScheduleDetailDialog
        schedule={selectedSchedule}
        open={!!selectedSchedule}
        onClose={() => setSelectedSchedule(null)}
        onEdit={(schedule) => {
          onEditSchedule(schedule);
          setSelectedSchedule(null);
        }}
        onDelete={(id) => {
          onDeleteSchedule(id);
          setSelectedSchedule(null);
        }}
      />
    </>
  );
}